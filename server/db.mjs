import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import {
  AGE_BANDS,
  MONTH_LABELS,
  PRIVACY_THRESHOLD,
  SENSITIVE_PRIVACY_THRESHOLD,
  VALID_SEXES,
} from './constants.mjs';
import {
  CONTEXT_QUESTIONS,
  CONTEXT_QUESTION_MAP,
  coarseAgeGroup,
  normalizeContextPayload,
  quarterKey,
} from './context.mjs';
import { getIcd11ByCode, resolveDiagnosis } from './icd11.mjs';
import { resolveLocation } from './locations.mjs';
import { getMedicationByCode, resolveMedication } from './medications.mjs';
import {
  ageFromDateOfBirth,
  clampInt,
  getAgeBand,
  lastNMonths,
  normalizeSex,
} from './privacy.mjs';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
export const defaultDataDir = process.env.VERCEL
  ? join('/tmp', 'toplam-data')
  : join(root, 'data');

const FACILITY_SCHEMA = `
  PRAGMA foreign_keys = ON;
  PRAGMA journal_mode = WAL;

  CREATE TABLE IF NOT EXISTS schema_migrations (
    name TEXT PRIMARY KEY,
    applied_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS facilities (
    id TEXT PRIMARY KEY,
    code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    facility_type TEXT NOT NULL,
    ownership TEXT NOT NULL,
    state_code TEXT NOT NULL,
    state_name TEXT NOT NULL,
    lga_code TEXT NOT NULL,
    lga_name TEXT NOT NULL,
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS patients (
    id TEXT PRIMARY KEY,
    facility_id TEXT NOT NULL REFERENCES facilities(id),
    hospital_number TEXT NOT NULL,
    full_name TEXT NOT NULL,
    date_of_birth TEXT,
    age_years INTEGER,
    sex TEXT NOT NULL,
    phone TEXT,
    state_code TEXT NOT NULL,
    state_name TEXT NOT NULL,
    lga_code TEXT NOT NULL,
    lga_name TEXT NOT NULL,
    ward TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    UNIQUE (facility_id, hospital_number)
  );

  CREATE INDEX IF NOT EXISTS idx_patients_facility_name
    ON patients (facility_id, full_name);

  CREATE TABLE IF NOT EXISTS encounters (
    id TEXT PRIMARY KEY,
    patient_id TEXT NOT NULL REFERENCES patients(id),
    facility_id TEXT NOT NULL REFERENCES facilities(id),
    encounter_date TEXT NOT NULL,
    outcome TEXT NOT NULL DEFAULT 'treated',
    source TEXT NOT NULL DEFAULT 'manual',
    client_submission_id TEXT UNIQUE,
    created_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_encounters_facility_date
    ON encounters (facility_id, encounter_date DESC);

  CREATE TABLE IF NOT EXISTS encounter_diagnoses (
    id TEXT PRIMARY KEY,
    encounter_id TEXT NOT NULL REFERENCES encounters(id) ON DELETE CASCADE,
    original_text TEXT NOT NULL,
    icd11_code TEXT NOT NULL,
    icd11_title TEXT NOT NULL,
    mapping_method TEXT NOT NULL,
    mapping_confidence REAL NOT NULL,
    is_primary INTEGER NOT NULL DEFAULT 1
  );

  CREATE INDEX IF NOT EXISTS idx_diagnoses_encounter
    ON encounter_diagnoses (encounter_id);

  CREATE INDEX IF NOT EXISTS idx_diagnoses_code
    ON encounter_diagnoses (icd11_code);

  CREATE TABLE IF NOT EXISTS import_jobs (
    id TEXT PRIMARY KEY,
    facility_id TEXT NOT NULL REFERENCES facilities(id),
    source TEXT NOT NULL,
    file_label TEXT,
    total_rows INTEGER NOT NULL,
    accepted_rows INTEGER NOT NULL,
    rejected_rows INTEGER NOT NULL,
    mapped_rows INTEGER NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sync_batches (
    id TEXT PRIMARY KEY,
    facility_id TEXT NOT NULL REFERENCES facilities(id),
    source TEXT NOT NULL,
    record_count INTEGER NOT NULL,
    accepted_count INTEGER NOT NULL,
    rejected_count INTEGER NOT NULL,
    status TEXT NOT NULL,
    received_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS encounter_context (
    encounter_id TEXT PRIMARY KEY REFERENCES encounters(id) ON DELETE CASCADE,
    context_consent INTEGER NOT NULL DEFAULT 0,
    age_18_plus INTEGER NOT NULL DEFAULT 0,
    tobacco_use TEXT,
    alcohol_use TEXT,
    last_exercise TEXT,
    last_intercourse TEXT,
    recent_new_partner TEXT,
    sleep_hours TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS prescriptions (
    id TEXT PRIMARY KEY,
    encounter_id TEXT NOT NULL REFERENCES encounters(id) ON DELETE CASCADE,
    facility_id TEXT NOT NULL REFERENCES facilities(id),
    diagnosis_code TEXT NOT NULL,
    diagnosis_title TEXT NOT NULL,
    medication_code TEXT NOT NULL,
    medication_name TEXT NOT NULL,
    medication_class TEXT NOT NULL,
    dose TEXT,
    frequency TEXT,
    route TEXT,
    duration_days INTEGER,
    quantity TEXT,
    instructions TEXT,
    created_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_prescriptions_encounter
    ON prescriptions (encounter_id);

  CREATE INDEX IF NOT EXISTS idx_prescriptions_facility_medication
    ON prescriptions (facility_id, medication_code);

  CREATE INDEX IF NOT EXISTS idx_prescriptions_diagnosis
    ON prescriptions (diagnosis_code);

  CREATE TABLE IF NOT EXISTS encounter_prescription_status (
    encounter_id TEXT PRIMARY KEY REFERENCES encounters(id) ON DELETE CASCADE,
    status TEXT NOT NULL CHECK (status IN ('prescribed', 'none', 'not_recorded')),
    no_medication_reason TEXT,
    created_at TEXT NOT NULL
  );
`;

const AGGREGATE_SCHEMA = `
  PRAGMA journal_mode = WAL;

  CREATE TABLE IF NOT EXISTS schema_migrations (
    name TEXT PRIMARY KEY,
    applied_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS facility_registry (
    id TEXT PRIMARY KEY,
    code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    facility_type TEXT NOT NULL,
    ownership TEXT NOT NULL,
    state_code TEXT NOT NULL,
    state_name TEXT NOT NULL,
    lga_code TEXT NOT NULL,
    lga_name TEXT NOT NULL,
    active INTEGER NOT NULL DEFAULT 1,
    registered_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS surveillance_aggregates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    facility_id TEXT NOT NULL,
    state_code TEXT NOT NULL,
    state_name TEXT NOT NULL,
    lga_code TEXT NOT NULL,
    lga_name TEXT NOT NULL,
    period_month TEXT NOT NULL,
    age_band TEXT NOT NULL,
    sex TEXT NOT NULL,
    disease_code TEXT NOT NULL,
    disease_title TEXT NOT NULL,
    case_count INTEGER NOT NULL CHECK (case_count > 0),
    updated_at TEXT NOT NULL,
    UNIQUE (
      facility_id,
      state_code,
      lga_code,
      period_month,
      age_band,
      sex,
      disease_code
    )
  );

  CREATE INDEX IF NOT EXISTS idx_aggregates_period
    ON surveillance_aggregates (period_month);

  CREATE INDEX IF NOT EXISTS idx_aggregates_geography
    ON surveillance_aggregates (state_code, lga_code);

  CREATE TABLE IF NOT EXISTS privacy_config (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_type TEXT NOT NULL,
    actor_role TEXT NOT NULL,
    details TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS correlation_aggregates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    period_quarter TEXT NOT NULL,
    age_group TEXT NOT NULL,
    sex TEXT NOT NULL,
    disease_code TEXT NOT NULL,
    disease_title TEXT NOT NULL,
    question_key TEXT NOT NULL,
    answer_key TEXT NOT NULL,
    case_count INTEGER NOT NULL CHECK (case_count > 0),
    updated_at TEXT NOT NULL,
    UNIQUE (
      period_quarter,
      age_group,
      sex,
      disease_code,
      question_key,
      answer_key
    )
  );

  CREATE INDEX IF NOT EXISTS idx_correlation_quarter
    ON correlation_aggregates (period_quarter);

  CREATE INDEX IF NOT EXISTS idx_correlation_disease
    ON correlation_aggregates (disease_code, question_key);

  CREATE TABLE IF NOT EXISTS prescription_aggregates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    period_quarter TEXT NOT NULL,
    age_band TEXT NOT NULL,
    sex TEXT NOT NULL,
    disease_code TEXT NOT NULL,
    disease_title TEXT NOT NULL,
    medication_code TEXT NOT NULL,
    medication_name TEXT NOT NULL,
    medication_class TEXT NOT NULL,
    outcome_group TEXT NOT NULL CHECK (outcome_group IN ('routine', 'escalated', 'other')),
    case_count INTEGER NOT NULL CHECK (case_count > 0),
    updated_at TEXT NOT NULL,
    UNIQUE (
      period_quarter,
      age_band,
      sex,
      disease_code,
      medication_code,
      outcome_group
    )
  );

  CREATE INDEX IF NOT EXISTS idx_prescription_aggregates_period
    ON prescription_aggregates (period_quarter);

  CREATE INDEX IF NOT EXISTS idx_prescription_aggregates_disease
    ON prescription_aggregates (disease_code, medication_code);
`;

function nowIso() {
  return new Date().toISOString();
}

function normalizeDate(value) {
  if (!value) return null;
  const text = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    const date = new Date(`${text}T00:00:00Z`);
    return Number.isNaN(date.getTime()) ? null : text;
  }
  const parsed = new Date(text);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString().slice(0, 10);
}

function mapFacility(row) {
  if (!row) return null;
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    facilityType: row.facility_type,
    ownership: row.ownership,
    stateCode: row.state_code,
    stateName: row.state_name,
    lgaCode: row.lga_code,
    lgaName: row.lga_name,
    active: Boolean(row.active),
  };
}

export function openDatabases(dataDir = defaultDataDir) {
  mkdirSync(dataDir, { recursive: true });
  const facilityDb = new DatabaseSync(join(dataDir, 'facility.db'));
  const aggregateDb = new DatabaseSync(join(dataDir, 'aggregate.db'));
  facilityDb.exec(FACILITY_SCHEMA);
  aggregateDb.exec(AGGREGATE_SCHEMA);
  aggregateDb
    .prepare(
      `INSERT INTO privacy_config (key, value)
       VALUES ('k_threshold', ?)
       ON CONFLICT(key) DO NOTHING`,
    )
    .run(String(PRIVACY_THRESHOLD));
  aggregateDb
    .prepare(
      `INSERT INTO privacy_config (key, value)
       VALUES ('sensitive_k_threshold', ?)
       ON CONFLICT(key) DO NOTHING`,
    )
    .run(String(SENSITIVE_PRIVACY_THRESHOLD));
  const appliedAt = nowIso();
  const recordMigration = facilityDb.prepare(
    `INSERT INTO schema_migrations (name, applied_at)
     VALUES (?, ?) ON CONFLICT(name) DO NOTHING`,
  );
  for (const migration of [
    '001_initial_schema',
    '002_encounter_context',
    '003_prescriptions',
  ]) {
    recordMigration.run(migration, appliedAt);
  }
  const recordAggregateMigration = aggregateDb.prepare(
    `INSERT INTO schema_migrations (name, applied_at)
     VALUES (?, ?) ON CONFLICT(name) DO NOTHING`,
  );
  for (const migration of [
    '001_initial_schema',
    '002_correlation_aggregates',
    '003_prescription_aggregates',
  ]) {
    recordAggregateMigration.run(migration, appliedAt);
  }
  return {
    dataDir,
    facilityDb,
    aggregateDb,
    close() {
      facilityDb.close();
      aggregateDb.close();
    },
  };
}

export function getPrivacyThreshold(ctx) {
  const row = ctx.aggregateDb
    .prepare("SELECT value FROM privacy_config WHERE key = 'k_threshold'")
    .get();
  return Number(row?.value ?? PRIVACY_THRESHOLD);
}

export function getSensitivePrivacyThreshold(ctx) {
  const row = ctx.aggregateDb
    .prepare(
      "SELECT value FROM privacy_config WHERE key = 'sensitive_k_threshold'",
    )
    .get();
  return Number(row?.value ?? SENSITIVE_PRIVACY_THRESHOLD);
}

export function registerFacility(ctx, facility) {
  const createdAt = facility.createdAt ?? nowIso();
  ctx.facilityDb
    .prepare(
      `INSERT INTO facilities (
        id, code, name, facility_type, ownership, state_code, state_name,
        lga_code, lga_name, active, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        code = excluded.code,
        name = excluded.name,
        facility_type = excluded.facility_type,
        ownership = excluded.ownership,
        state_code = excluded.state_code,
        state_name = excluded.state_name,
        lga_code = excluded.lga_code,
        lga_name = excluded.lga_name,
        active = excluded.active`,
    )
    .run(
      facility.id,
      facility.code,
      facility.name,
      facility.facilityType,
      facility.ownership,
      facility.stateCode,
      facility.stateName,
      facility.lgaCode,
      facility.lgaName,
      facility.active === false ? 0 : 1,
      createdAt,
    );

  ctx.aggregateDb
    .prepare(
      `INSERT INTO facility_registry (
        id, code, name, facility_type, ownership, state_code, state_name,
        lga_code, lga_name, active, registered_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        code = excluded.code,
        name = excluded.name,
        facility_type = excluded.facility_type,
        ownership = excluded.ownership,
        state_code = excluded.state_code,
        state_name = excluded.state_name,
        lga_code = excluded.lga_code,
        lga_name = excluded.lga_name,
        active = excluded.active`,
    )
    .run(
      facility.id,
      facility.code,
      facility.name,
      facility.facilityType,
      facility.ownership,
      facility.stateCode,
      facility.stateName,
      facility.lgaCode,
      facility.lgaName,
      facility.active === false ? 0 : 1,
      createdAt,
    );
  return mapFacility(
    ctx.facilityDb
      .prepare('SELECT * FROM facilities WHERE id = ?')
      .get(facility.id),
  );
}

export function getFacilityRegistry(ctx) {
  return ctx.facilityDb
    .prepare('SELECT * FROM facilities ORDER BY state_name, name')
    .all()
    .map(mapFacility);
}

export function getFacility(ctx, facilityId) {
  return mapFacility(
    ctx.facilityDb
      .prepare('SELECT * FROM facilities WHERE id = ?')
      .get(facilityId),
  );
}

function normalizeDiagnosisPayload(diagnosis) {
  if (!diagnosis || typeof diagnosis !== 'object') return null;
  const originalText = String(
    diagnosis.originalText ?? diagnosis.diseaseText ?? diagnosis.disease ?? '',
  ).trim();
  const selectedCode = String(
    diagnosis.icd11Code ?? diagnosis.code ?? '',
  ).trim();
  if (!originalText && !selectedCode) return null;

  if (selectedCode) {
    const entry = getIcd11ByCode(selectedCode);
    if (!entry) return null;
    return {
      originalText: originalText || entry.title,
      code: entry.code,
      title: entry.title,
      method: 'selected',
      confidence: 1,
    };
  }

  const resolved = resolveDiagnosis(originalText);
  if (!resolved.matched) return null;
  return {
    originalText,
    code: resolved.entry.code,
    title: resolved.entry.title,
    method: resolved.method,
    confidence: resolved.confidence,
  };
}

const VALID_OUTCOMES = ['treated', 'admitted', 'referred', 'died'];
const VALID_NO_MEDICATION_REASONS = [
  'none_indicated',
  'diagnostic_only',
  'referral_only',
  'out_of_stock',
  'declined',
  'other',
];

function normalizeOutcomeValue(value) {
  const normalized = String(value ?? 'treated').trim().toLowerCase();
  return VALID_OUTCOMES.includes(normalized) ? normalized : 'treated';
}

function outcomeGroupFor(outcome) {
  return outcome === 'treated' ? 'routine' : 'escalated';
}

function normalizeNoMedicationReason(value) {
  const normalized = String(value ?? '').trim().toLowerCase();
  return VALID_NO_MEDICATION_REASONS.includes(normalized) ? normalized : null;
}

function normalizePrescriptionPayload(item, diagnoses) {
  if (!item || typeof item !== 'object') return null;
  const codeInput = String(
    item.medicationCode ?? item.medication_code ?? item.code ?? '',
  ).trim();
  const nameInput = String(
    item.medicationName ??
      item.medication_name ??
      item.medication ??
      item.name ??
      item.text ??
      '',
  ).trim();

  let medication = codeInput ? getMedicationByCode(codeInput) : null;
  if (!medication && nameInput) {
    const resolved = resolveMedication(nameInput);
    if (resolved.matched) medication = resolved.entry;
  }
  if (!medication) return null;

  const diagnosisInput = String(
    item.diagnosisCode ?? item.diagnosis_code ?? item.forDiagnosis ?? '',
  ).trim().toUpperCase();
  let diagnosis = diagnosisInput
    ? diagnoses.find(
        (entry) =>
          entry.code.toUpperCase() === diagnosisInput ||
          entry.code.toUpperCase().startsWith(`${diagnosisInput}.`),
      )
    : null;
  diagnosis = diagnosis ?? diagnoses[0];
  if (!diagnosis) return null;

  const rawDuration = Number(
    item.durationDays ??
      item.duration_days ??
      item.duration ??
      medication.defaultDurationDays,
  );
  const durationDays =
    Number.isFinite(rawDuration) && rawDuration >= 0 && rawDuration <= 365
      ? Math.round(rawDuration)
      : medication.defaultDurationDays;

  return {
    code: medication.code,
    name: medication.name,
    medicationClass: medication.class,
    diagnosisCode: diagnosis.code,
    diagnosisTitle: diagnosis.title,
    dose: String(
      item.dose ?? item.medicationDose ?? item.medication_dose ?? medication.defaultDose,
    ).trim() || medication.defaultDose,
    frequency:
      String(
        item.frequency ??
          item.medicationFrequency ??
          item.medication_frequency ??
          medication.defaultFrequency,
      ).trim() || medication.defaultFrequency,
    route:
      String(
        item.route ??
          item.medicationRoute ??
          item.medication_route ??
          medication.route,
      ).trim() || medication.route,
    durationDays,
    quantity:
      String(
        item.quantity ??
          item.medicationQuantity ??
          item.medication_quantity ??
          '',
      ).trim() || null,
    instructions:
      String(
        item.instructions ??
          item.medicationInstructions ??
          item.medication_instructions ??
          '',
      ).trim() || null,
  };
}

function upsertPatient(ctx, facility, payload, timestamp) {
  const patientInput = payload.patient ?? payload;
  const hospitalNumber = String(
    patientInput.hospitalNumber ?? patientInput.hospital_number ?? '',
  ).trim();
  const fullName = String(
    patientInput.fullName ?? patientInput.patientName ?? patientInput.patient_name ?? '',
  )
    .trim()
    .replace(/\s+/g, ' ');
  if (!hospitalNumber) {
    return { error: 'Hospital number is required.' };
  }
  if (!fullName) {
    return { error: 'Patient name is required.' };
  }

  const stateInput =
    patientInput.stateCode ?? patientInput.state ?? patientInput.stateName;
  const lgaInput =
    patientInput.lgaCode ?? patientInput.lga ?? patientInput.lgaName;
  const location =
    stateInput || lgaInput
      ? resolveLocation({
          stateCode: patientInput.stateCode,
          stateName: patientInput.stateName ?? patientInput.state,
          lgaCode: patientInput.lgaCode,
          lgaName: patientInput.lgaName ?? patientInput.lga,
        })
      : {
          stateCode: facility.stateCode,
          stateName: facility.stateName,
          lgaCode: facility.lgaCode,
          lgaName: facility.lgaName,
        };
  if (location.error) return location;

  const dateOfBirth = normalizeDate(patientInput.dateOfBirth);
  const suppliedAge = Number.parseInt(
    String(patientInput.ageYears ?? patientInput.age ?? ''),
    10,
  );
  const ageYears =
    Number.isFinite(suppliedAge) && suppliedAge >= 0 && suppliedAge <= 130
      ? suppliedAge
      : ageFromDateOfBirth(dateOfBirth);
  if (ageYears === null || ageYears === undefined) {
    return { error: 'A valid age or date of birth is required.' };
  }

  const sex = normalizeSex(patientInput.sex ?? patientInput.gender);
  const phone = String(patientInput.phone ?? '').trim() || null;
  const ward = String(patientInput.ward ?? '').trim() || null;

  const existing = ctx.facilityDb
    .prepare(
      'SELECT id FROM patients WHERE facility_id = ? AND hospital_number = ?',
    )
    .get(facility.id, hospitalNumber);

  let patientId;
  if (existing) {
    patientId = existing.id;
    ctx.facilityDb
      .prepare(
        `UPDATE patients SET
          full_name = ?,
          date_of_birth = COALESCE(?, date_of_birth),
          age_years = ?,
          sex = ?,
          phone = COALESCE(?, phone),
          state_code = ?,
          state_name = ?,
          lga_code = ?,
          lga_name = ?,
          ward = COALESCE(?, ward),
          updated_at = ?
         WHERE id = ?`,
      )
      .run(
        fullName,
        dateOfBirth,
        ageYears,
        sex,
        phone,
        location.stateCode,
        location.stateName,
        location.lgaCode,
        location.lgaName,
        ward,
        timestamp,
        patientId,
      );
  } else {
    patientId = `pat_${randomUUID()}`;
    ctx.facilityDb
      .prepare(
        `INSERT INTO patients (
          id, facility_id, hospital_number, full_name, date_of_birth,
          age_years, sex, phone, state_code, state_name, lga_code, lga_name,
          ward, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        patientId,
        facility.id,
        hospitalNumber,
        fullName,
        dateOfBirth,
        ageYears,
        sex,
        phone,
        location.stateCode,
        location.stateName,
        location.lgaCode,
        location.lgaName,
        ward,
        timestamp,
        timestamp,
      );
  }

  return {
    patient: {
      id: patientId,
      hospitalNumber,
      fullName,
      dateOfBirth,
      ageYears,
      sex,
      stateCode: location.stateCode,
      stateName: location.stateName,
      lgaCode: location.lgaCode,
      lgaName: location.lgaName,
      ward,
    },
  };
}

function incrementAggregate(ctx, facility, patient, encounterDate, diagnosis, timestamp) {
  const ageBand = getAgeBand(patient.ageYears);
  const periodMonth = encounterDate.slice(0, 7);
  ctx.aggregateDb
    .prepare(
      `INSERT INTO surveillance_aggregates (
        facility_id, state_code, state_name, lga_code, lga_name,
        period_month, age_band, sex, disease_code, disease_title,
        case_count, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
      ON CONFLICT (
        facility_id, state_code, lga_code, period_month, age_band, sex, disease_code
      ) DO UPDATE SET
        case_count = case_count + 1,
        state_name = excluded.state_name,
        lga_name = excluded.lga_name,
        disease_title = excluded.disease_title,
        updated_at = excluded.updated_at`,
    )
    .run(
      facility.id,
      patient.stateCode,
      patient.stateName,
      patient.lgaCode,
      patient.lgaName,
      periodMonth,
      ageBand,
      patient.sex,
      diagnosis.code,
      diagnosis.title,
      timestamp,
    );
}

function incrementPrescriptionAggregate(
  ctx,
  patient,
  encounterDate,
  prescription,
  outcomeGroup,
  timestamp,
) {
  const periodQuarter = quarterKey(encounterDate);
  if (!periodQuarter) return;
  const ageBand = getAgeBand(patient.ageYears) ?? 'unknown';
  ctx.aggregateDb
    .prepare(
      `INSERT INTO prescription_aggregates (
        period_quarter, age_band, sex, disease_code, disease_title,
        medication_code, medication_name, medication_class, outcome_group,
        case_count, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
      ON CONFLICT (
        period_quarter, age_band, sex, disease_code, medication_code, outcome_group
      ) DO UPDATE SET
        case_count = case_count + 1,
        disease_title = excluded.disease_title,
        medication_name = excluded.medication_name,
        medication_class = excluded.medication_class,
        updated_at = excluded.updated_at`,
    )
    .run(
      periodQuarter,
      ageBand,
      patient.sex,
      prescription.diagnosisCode,
      prescription.diagnosisTitle,
      prescription.code,
      prescription.name,
      prescription.medicationClass,
      outcomeGroup,
      timestamp,
    );
}

function storeEncounterContext(ctx, encounterId, contextResult, timestamp) {
  if (!contextResult.consent) return false;
  const values = contextResult.values;
  const entries = Object.entries(values).filter(([, value]) => value);
  if (!entries.length) return false;

  ctx.facilityDb
    .prepare(
      `INSERT INTO encounter_context (
        encounter_id, context_consent, age_18_plus, tobacco_use, alcohol_use,
        last_exercise, last_intercourse, recent_new_partner, sleep_hours,
        created_at
      ) VALUES (?, 1, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      encounterId,
      contextResult.age18Plus ? 1 : 0,
      values.tobacco_use ?? null,
      values.alcohol_use ?? null,
      values.last_exercise ?? null,
      values.last_intercourse ?? null,
      values.recent_new_partner ?? null,
      values.sleep_hours ?? null,
      timestamp,
    );
  return true;
}

function storeEncounterPrescriptions(
  ctx,
  encounterId,
  facilityId,
  prescriptions,
  prescriptionStatus,
  noMedicationReason,
  timestamp,
) {
  ctx.facilityDb
    .prepare(
      `INSERT INTO encounter_prescription_status (
        encounter_id, status, no_medication_reason, created_at
      ) VALUES (?, ?, ?, ?)`,
    )
    .run(
      encounterId,
      prescriptionStatus,
      prescriptionStatus === 'none' ? noMedicationReason : null,
      timestamp,
    );

  const insert = ctx.facilityDb.prepare(
    `INSERT INTO prescriptions (
      id, encounter_id, facility_id, diagnosis_code, diagnosis_title,
      medication_code, medication_name, medication_class, dose, frequency,
      route, duration_days, quantity, instructions, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  for (const prescription of prescriptions) {
    insert.run(
      `rx_${randomUUID()}`,
      encounterId,
      facilityId,
      prescription.diagnosisCode,
      prescription.diagnosisTitle,
      prescription.code,
      prescription.name,
      prescription.medicationClass,
      prescription.dose,
      prescription.frequency,
      prescription.route,
      prescription.durationDays,
      prescription.quantity,
      prescription.instructions,
      timestamp,
    );
  }
}

function incrementCorrelationAggregate(
  ctx,
  {
    periodQuarter,
    ageGroup,
    sex,
    diseaseCode,
    diseaseTitle,
    questionKey,
    answerKey,
    timestamp,
  },
) {
  ctx.aggregateDb
    .prepare(
      `INSERT INTO correlation_aggregates (
        period_quarter, age_group, sex, disease_code, disease_title,
        question_key, answer_key, case_count, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)
      ON CONFLICT (
        period_quarter, age_group, sex, disease_code, question_key, answer_key
      ) DO UPDATE SET
        case_count = case_count + 1,
        disease_title = excluded.disease_title,
        updated_at = excluded.updated_at`,
    )
    .run(
      periodQuarter,
      ageGroup,
      sex,
      diseaseCode,
      diseaseTitle,
      questionKey,
      answerKey,
      timestamp,
    );
}

function incrementContextAggregates(
  ctx,
  patient,
  encounterDate,
  diagnoses,
  values,
  timestamp,
) {
  const entries = Object.entries(values).filter(([, value]) => value);
  if (!entries.length) return;
  const periodQuarter = quarterKey(encounterDate);
  const ageGroup = coarseAgeGroup(patient.ageYears);
  if (!periodQuarter) return;

  for (const [questionKey, answerKey] of entries) {
    incrementCorrelationAggregate(ctx, {
      periodQuarter,
      ageGroup,
      sex: patient.sex,
      diseaseCode: 'ALL',
      diseaseTitle: 'All recorded conditions',
      questionKey,
      answerKey,
      timestamp,
    });
    for (const diagnosis of diagnoses) {
      incrementCorrelationAggregate(ctx, {
        periodQuarter,
        ageGroup,
        sex: patient.sex,
        diseaseCode: diagnosis.code,
        diseaseTitle: diagnosis.title,
        questionKey,
        answerKey,
        timestamp,
      });
    }
  }
}

export function recordEncounter(
  ctx,
  facilityId,
  payload,
  { transactionOpen = false } = {},
) {
  const facility = getFacility(ctx, facilityId);
  if (!facility) return { ok: false, error: 'Health facility was not found.' };

  const encounterInput = payload.encounter ?? payload;
  const encounterDate = normalizeDate(
    encounterInput.encounterDate ??
      encounterInput.encounter_date ??
      encounterInput.date,
  );
  if (!encounterDate) {
    return { ok: false, error: 'A valid encounter date is required.' };
  }

  const diagnosisInputs = Array.isArray(payload.diagnoses)
    ? payload.diagnoses
    : [
        {
          originalText:
            payload.originalText ??
            payload.diseaseText ??
            payload.disease_text ??
            payload.disease ??
            '',
          icd11Code: payload.icd11Code ?? payload.icd11_code,
        },
      ];

  const diagnoses = [];
  for (const input of diagnosisInputs) {
    const normalized = normalizeDiagnosisPayload(input);
    if (!normalized) {
      return {
        ok: false,
        error:
          'The diagnosis could not be mapped to the configured ICD-11 catalog.',
      };
    }
    diagnoses.push(normalized);
  }
  if (!diagnoses.length) {
    return { ok: false, error: 'At least one diagnosis is required.' };
  }

  const rawPrescriptionInputs = Array.isArray(payload.prescriptions)
    ? payload.prescriptions
    : Array.isArray(payload.medications)
      ? payload.medications
      : [];
  const prescriptions = [];
  const seenPrescriptions = new Set();
  for (const input of rawPrescriptionInputs) {
    const normalized = normalizePrescriptionPayload(input, diagnoses);
    if (!normalized) {
      return {
        ok: false,
        error:
          'The prescribed medicine could not be mapped to the configured medication catalogue.',
      };
    }
    const key = `${normalized.code}|${normalized.diagnosisCode}`;
    if (seenPrescriptions.has(key)) continue;
    seenPrescriptions.add(key);
    prescriptions.push(normalized);
  }
  const noMedicationInput =
    payload.noMedication ??
    encounterInput.noMedication ??
    payload.no_medication ??
    encounterInput.no_medication ??
    false;
  const noMedication =
    typeof noMedicationInput === 'boolean'
      ? noMedicationInput
      : ['true', '1', 'yes'].includes(
          String(noMedicationInput).trim().toLowerCase(),
        );
  const noMedicationReason = normalizeNoMedicationReason(
    payload.noMedicationReason ??
      encounterInput.noMedicationReason ??
      payload.no_medication_reason ??
      encounterInput.no_medication_reason,
  );
  const prescriptionStatus = prescriptions.length
    ? 'prescribed'
    : noMedication
      ? 'none'
      : 'not_recorded';

  const timestamp = nowIso();
  const clientSubmissionId = String(
    payload.clientSubmissionId ??
      encounterInput.clientSubmissionId ??
      payload.clientId ??
      '',
  ).trim();

  if (clientSubmissionId) {
    const duplicate = ctx.facilityDb
      .prepare(
        'SELECT id FROM encounters WHERE client_submission_id = ?',
      )
      .get(clientSubmissionId);
    if (duplicate) {
      return {
        ok: true,
        duplicate: true,
        encounterId: duplicate.id,
        diagnoses,
      };
    }
  }

  if (!transactionOpen) ctx.facilityDb.exec('BEGIN IMMEDIATE');
  try {
    const patientResult = upsertPatient(ctx, facility, payload, timestamp);
    if (patientResult.error) {
      if (!transactionOpen) ctx.facilityDb.exec('ROLLBACK');
      return { ok: false, error: patientResult.error };
    }

    const encounterId = `enc_${randomUUID()}`;
    const outcome = normalizeOutcomeValue(
      encounterInput.outcome ?? payload.outcome ?? 'treated',
    );
    const source =
      String(encounterInput.source ?? payload.source ?? 'manual').trim() ||
      'manual';

    ctx.facilityDb
      .prepare(
        `INSERT INTO encounters (
          id, patient_id, facility_id, encounter_date, outcome, source,
          client_submission_id, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        encounterId,
        patientResult.patient.id,
        facility.id,
        encounterDate,
        outcome,
        source,
        clientSubmissionId || null,
        timestamp,
      );

    const insertDiagnosis = ctx.facilityDb.prepare(
      `INSERT INTO encounter_diagnoses (
        id, encounter_id, original_text, icd11_code, icd11_title,
        mapping_method, mapping_confidence, is_primary
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    );

    diagnoses.forEach((diagnosis, index) => {
      insertDiagnosis.run(
        `dx_${randomUUID()}`,
        encounterId,
        diagnosis.originalText,
        diagnosis.code,
        diagnosis.title,
        diagnosis.method,
        diagnosis.confidence,
        index === 0 ? 1 : 0,
      );
    });

    const contextResult = normalizeContextPayload(
      payload,
      patientResult.patient.ageYears,
    );
    const contextStored = storeEncounterContext(
      ctx,
      encounterId,
      contextResult,
      timestamp,
    );
    storeEncounterPrescriptions(
      ctx,
      encounterId,
      facility.id,
      prescriptions,
      prescriptionStatus,
      noMedicationReason,
      timestamp,
    );

    if (!transactionOpen) {
      ctx.facilityDb.exec('COMMIT');
    }

    if (!transactionOpen) ctx.aggregateDb.exec('BEGIN IMMEDIATE');
    try {
      for (const diagnosis of diagnoses) {
        incrementAggregate(
          ctx,
          facility,
          patientResult.patient,
          encounterDate,
          diagnosis,
          timestamp,
        );
      }
      if (contextStored) {
        incrementContextAggregates(
          ctx,
          patientResult.patient,
          encounterDate,
          diagnoses,
          contextResult.values,
          timestamp,
        );
      }
      for (const prescription of prescriptions) {
        incrementPrescriptionAggregate(
          ctx,
          patientResult.patient,
          encounterDate,
          prescription,
          outcomeGroupFor(outcome),
          timestamp,
        );
      }
      if (!transactionOpen) ctx.aggregateDb.exec('COMMIT');
    } catch (error) {
      if (!transactionOpen) ctx.aggregateDb.exec('ROLLBACK');
      throw error;
    }

    return {
      ok: true,
      duplicate: false,
      encounterId,
      patient: patientResult.patient,
      diagnoses,
      prescriptions,
      prescriptionStatus,
      contextRecorded: contextStored,
    };
  } catch (error) {
    if (!transactionOpen) {
      try {
        ctx.facilityDb.exec('ROLLBACK');
      } catch {
        // Transaction already closed.
      }
    }
    throw error;
  }
}

export function recordBatch(
  ctx,
  facilityId,
  rows,
  { source = 'excel', fileLabel = 'Uploaded records' } = {},
) {
  const facility = getFacility(ctx, facilityId);
  if (!facility) return { ok: false, error: 'Health facility was not found.' };
  if (!Array.isArray(rows) || !rows.length) {
    return { ok: false, error: 'No rows were supplied.' };
  }

  const accepted = [];
  const rejected = [];

  ctx.facilityDb.exec('BEGIN IMMEDIATE');
  ctx.aggregateDb.exec('BEGIN IMMEDIATE');
  try {
    rows.forEach((row, index) => {
      const result = recordEncounter(
        ctx,
        facilityId,
        {
          ...row,
          source: row.source ?? source,
          encounter: {
            ...(row.encounter ?? {}),
            encounterDate:
              row.encounter?.encounterDate ??
              row.encounterDate ??
              row.encounter_date ??
              row.date,
            source: row.encounter?.source ?? source,
          },
        },
        { transactionOpen: true },
      );
      if (result.ok) {
        accepted.push({
          rowNumber: row.rowNumber ?? index + 2,
          encounterId: result.encounterId,
          duplicate: result.duplicate,
          patientName: result.patient?.fullName,
          diagnoses: result.diagnoses,
          prescriptions: result.prescriptions,
          prescriptionStatus: result.prescriptionStatus,
        });
      } else {
        rejected.push({
          rowNumber: row.rowNumber ?? index + 2,
          error: result.error,
          row,
        });
      }
    });
    ctx.facilityDb.exec('COMMIT');
    ctx.aggregateDb.exec('COMMIT');
  } catch (error) {
    try {
      ctx.facilityDb.exec('ROLLBACK');
    } catch {
      // Ignore already-closed transaction.
    }
    try {
      ctx.aggregateDb.exec('ROLLBACK');
    } catch {
      // Ignore already-closed transaction.
    }
    throw error;
  }

  const now = nowIso();
  const mappedRows = accepted.reduce(
    (total, item) => total + (item.diagnoses?.length ?? 0),
    0,
  );
  ctx.facilityDb
    .prepare(
      `INSERT INTO import_jobs (
        id, facility_id, source, file_label, total_rows, accepted_rows,
        rejected_rows, mapped_rows, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      `imp_${randomUUID()}`,
      facilityId,
      source,
      fileLabel,
      rows.length,
      accepted.length,
      rejected.length,
      mappedRows,
      now,
    );

  ctx.facilityDb
    .prepare(
      `INSERT INTO sync_batches (
        id, facility_id, source, record_count, accepted_count,
        rejected_count, status, received_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      `sync_${randomUUID()}`,
      facilityId,
      source,
      rows.length,
      accepted.length,
      rejected.length,
      rejected.length ? 'partial' : 'completed',
      now,
    );

  return {
    ok: true,
    total: rows.length,
    accepted: accepted.length,
    rejected: rejected.length,
    mappedRows,
    rejectedRows: rejected.slice(0, 50),
  };
}

export function rebuildAggregates(ctx) {
  ctx.aggregateDb.exec('BEGIN IMMEDIATE');
  try {
    ctx.aggregateDb.exec('DELETE FROM surveillance_aggregates');
    ctx.aggregateDb.exec('DELETE FROM correlation_aggregates');
    ctx.aggregateDb.exec('DELETE FROM prescription_aggregates');
    const rows = ctx.facilityDb
      .prepare(
        `SELECT
          e.id AS encounter_id,
          e.facility_id,
          e.encounter_date,
          p.age_years,
          p.sex,
          p.state_code,
          p.state_name,
          p.lga_code,
          p.lga_name,
          d.icd11_code,
          d.icd11_title
         FROM encounters e
         JOIN patients p ON p.id = e.patient_id
         JOIN encounter_diagnoses d ON d.encounter_id = e.id`,
      )
      .all();
    const insert = ctx.aggregateDb.prepare(
      `INSERT INTO surveillance_aggregates (
        facility_id, state_code, state_name, lga_code, lga_name,
        period_month, age_band, sex, disease_code, disease_title,
        case_count, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
      ON CONFLICT (
        facility_id, state_code, lga_code, period_month, age_band, sex, disease_code
      ) DO UPDATE SET case_count = case_count + 1`,
    );
    const timestamp = nowIso();
    for (const row of rows) {
      insert.run(
        row.facility_id,
        row.state_code,
        row.state_name,
        row.lga_code,
        row.lga_name,
        String(row.encounter_date).slice(0, 7),
        getAgeBand(row.age_years) ?? 'unknown',
        row.sex,
        row.icd11_code,
        row.icd11_title,
        timestamp,
      );
    }

    const diagnosesByEncounter = new Map();
    for (const diagnosis of ctx.facilityDb
      .prepare(
        `SELECT encounter_id, icd11_code, icd11_title
         FROM encounter_diagnoses`,
      )
      .all()) {
      const current = diagnosesByEncounter.get(diagnosis.encounter_id) ?? [];
      current.push({
        code: diagnosis.icd11_code,
        title: diagnosis.icd11_title,
      });
      diagnosesByEncounter.set(diagnosis.encounter_id, current);
    }

    const contextRows = ctx.facilityDb
      .prepare(
        `SELECT
          c.*,
          e.encounter_date,
          p.age_years,
          p.sex
         FROM encounter_context c
         JOIN encounters e ON e.id = c.encounter_id
         JOIN patients p ON p.id = e.patient_id
         WHERE c.context_consent = 1`,
      )
      .all();
    for (const contextRow of contextRows) {
      const values = {};
      for (const question of CONTEXT_QUESTIONS) {
        const value = contextRow[question.key];
        if (value) values[question.key] = value;
      }
      if (!Object.keys(values).length) continue;
      incrementContextAggregates(
        ctx,
        { ageYears: contextRow.age_years, sex: contextRow.sex },
        contextRow.encounter_date,
        diagnosesByEncounter.get(contextRow.encounter_id) ?? [],
        values,
        timestamp,
      );
    }

    const prescriptionRows = ctx.facilityDb
      .prepare(
        `SELECT
          pr.diagnosis_code,
          pr.diagnosis_title,
          pr.medication_code,
          pr.medication_name,
          pr.medication_class,
          e.encounter_date,
          e.outcome,
          p.age_years,
          p.sex
         FROM prescriptions pr
         JOIN encounters e ON e.id = pr.encounter_id
         JOIN patients p ON p.id = e.patient_id`,
      )
      .all();
    for (const row of prescriptionRows) {
      incrementPrescriptionAggregate(
        ctx,
        { ageYears: row.age_years, sex: row.sex },
        row.encounter_date,
        {
          diagnosisCode: row.diagnosis_code,
          diagnosisTitle: row.diagnosis_title,
          code: row.medication_code,
          name: row.medication_name,
          medicationClass: row.medication_class,
        },
        outcomeGroupFor(row.outcome),
        timestamp,
      );
    }
    ctx.aggregateDb.exec('COMMIT');
    return {
      ok: true,
      sourceEncounters: rows.length,
      contextEncounters: contextRows.length,
      prescriptionItems: prescriptionRows.length,
    };
  } catch (error) {
    ctx.aggregateDb.exec('ROLLBACK');
    throw error;
  }
}

function buildAdminQuery(filters, months) {
  const monthList = lastNMonths(months);
  const clauses = ['period_month >= ?', 'period_month <= ?'];
  const params = [monthList[0], monthList[monthList.length - 1]];

  if (filters.stateCode) {
    clauses.push('state_code = ?');
    params.push(filters.stateCode);
  }
  if (filters.lgaCode) {
    clauses.push('lga_code = ?');
    params.push(filters.lgaCode);
  }
  if (filters.diseaseCode) {
    clauses.push('disease_code = ?');
    params.push(filters.diseaseCode);
  }
  if (filters.sex && VALID_SEXES.includes(filters.sex)) {
    clauses.push('sex = ?');
    params.push(filters.sex);
  }
  if (filters.ageBand && AGE_BANDS.includes(filters.ageBand)) {
    clauses.push('age_band = ?');
    params.push(filters.ageBand);
  }

  const sql = `
    SELECT
      facility_id,
      state_code,
      state_name,
      lga_code,
      lga_name,
      period_month,
      age_band,
      sex,
      disease_code,
      disease_title,
      SUM(case_count) AS cases
    FROM surveillance_aggregates
    WHERE ${clauses.join(' AND ')}
    GROUP BY
      facility_id, state_code, state_name, lga_code, lga_name, period_month,
      age_band, sex, disease_code, disease_title
    ORDER BY cases DESC
  `;
  return { sql, params, monthList };
}

function addRawCount(map, key, label, cases, extra = {}) {
  const current = map.get(key);
  if (current) {
    current.cases += cases;
    if (extra.code && !current.code) current.code = extra.code;
    if (extra.stateCode && !current.stateCode) current.stateCode = extra.stateCode;
    if (extra.stateName && !current.stateName) current.stateName = extra.stateName;
  } else {
    map.set(key, {
      key,
      label,
      cases,
      ...extra,
    });
  }
}

export function getAdminOverview(ctx, rawFilters = {}) {
  const k = getPrivacyThreshold(ctx);
  const months = clampInt(rawFilters.months, 1, 24, 12);
  const filters = {
    stateCode: String(rawFilters.stateCode ?? '').trim() || null,
    lgaCode: String(rawFilters.lgaCode ?? '').trim() || null,
    diseaseCode: String(rawFilters.diseaseCode ?? '').trim().toUpperCase() || null,
    sex: String(rawFilters.sex ?? '').trim().toLowerCase() || null,
    ageBand: String(rawFilters.ageBand ?? '').trim() || null,
  };
  const { sql, params, monthList } = buildAdminQuery(filters, months);
  const rawRows = ctx.aggregateDb.prepare(sql).all(...params);
  const rawTotal = rawRows.reduce((sum, row) => sum + row.cases, 0);
  const totalCases = rawTotal >= k ? rawTotal : 0;

  const facilityMap = new Map();
  const monthlyMap = new Map(monthList.map((month) => [month, 0]));
  const diseaseMap = new Map();
  const stateMap = new Map();
  const lgaMap = new Map();
  const ageMap = new Map(AGE_BANDS.map((band) => [band, 0]));
  const sexMap = new Map(VALID_SEXES.map((sex) => [sex, 0]));
  const pairMap = new Map();

  for (const row of rawRows) {
    const cases = Number(row.cases);
    addRawCount(facilityMap, row.facility_id, row.facility_id, cases);
    monthlyMap.set(
      row.period_month,
      (monthlyMap.get(row.period_month) ?? 0) + cases,
    );
    addRawCount(diseaseMap, row.disease_code, row.disease_title, cases, {
      code: row.disease_code,
    });
    addRawCount(stateMap, row.state_code, row.state_name, cases, {
      code: row.state_code,
      stateName: row.state_name,
    });
    addRawCount(
      lgaMap,
      `${row.state_code}|${row.lga_code}`,
      row.lga_name,
      cases,
      {
        code: row.lga_code,
        stateCode: row.state_code,
        stateName: row.state_name,
      },
    );
    ageMap.set(row.age_band, (ageMap.get(row.age_band) ?? 0) + cases);
    sexMap.set(row.sex, (sexMap.get(row.sex) ?? 0) + cases);
    addRawCount(
      pairMap,
      `${row.disease_code}|${row.state_code}`,
      row.disease_title,
      cases,
      {
        diseaseCode: row.disease_code,
        stateCode: row.state_code,
        stateName: row.state_name,
      },
    );
  }

  const allDiseases = [...diseaseMap.values()];
  const allStates = [...stateMap.values()];
  const allLgas = [...lgaMap.values()];
  const allPairs = [...pairMap.values()];
  const allFacilities = [...facilityMap.values()];
  const allAges = AGE_BANDS.map((band) => ({
    key: band,
    cases: ageMap.get(band) ?? 0,
  }));
  const allSexes = VALID_SEXES.map((sex) => ({
    key: sex,
    cases: sexMap.get(sex) ?? 0,
  }));
  const allMonths = monthList.map((month) => ({
    key: month,
    cases: monthlyMap.get(month) ?? 0,
  }));

  const isSmall = (value) => value > 0 && value < k;
  const suppressionCounts = {
    diseases: allDiseases.filter((item) => isSmall(item.cases)).length,
    states: allStates.filter((item) => isSmall(item.cases)).length,
    lgas: allLgas.filter((item) => isSmall(item.cases)).length,
    ageBands: allAges.filter((item) => isSmall(item.cases)).length,
    sex: allSexes.filter((item) => isSmall(item.cases)).length,
    months: allMonths.filter((item) => isSmall(item.cases)).length,
    signals: allPairs.filter((item) => isSmall(item.cases)).length,
  };
  const suppressedCells = Object.values(suppressionCounts).reduce(
    (sum, value) => sum + value,
    0,
  );

  const safeDiseases = allDiseases.filter((item) => item.cases >= k);
  const safeStates = allStates.filter((item) => item.cases >= k);
  const safeLgas = allLgas.filter((item) => item.cases >= k);
  const safePairs = allPairs.filter((item) => item.cases >= k);
  const safeFacilities = allFacilities.filter((item) => item.cases >= k);

  const lgaCountByState = new Map();
  for (const lga of safeLgas) {
    lgaCountByState.set(
      lga.stateCode,
      (lgaCountByState.get(lga.stateCode) ?? 0) + 1,
    );
  }

  const topDiseases = safeDiseases
    .sort((a, b) => b.cases - a.cases)
    .slice(0, 8)
    .map((item) => ({
      code: item.code,
      title: item.label,
      cases: item.cases,
      share: totalCases ? Number((item.cases / totalCases).toFixed(4)) : 0,
    }));

  const byState = safeStates
    .sort((a, b) => b.cases - a.cases)
    .slice(0, 12)
    .map((item) => ({
      stateCode: item.code,
      stateName: item.label,
      cases: item.cases,
      lgasReporting: lgaCountByState.get(item.code) ?? 0,
      share: totalCases ? Number((item.cases / totalCases).toFixed(4)) : 0,
    }));

  const byLga = safeLgas
    .sort((a, b) => b.cases - a.cases)
    .slice(0, 12)
    .map((item) => ({
      lgaCode: item.code,
      lgaName: item.label,
      stateName: item.stateName,
      cases: item.cases,
    }));

  const signals = safePairs
    .sort((a, b) => b.cases - a.cases)
    .slice(0, 6)
    .map((item) => ({
      diseaseTitle: item.label,
      stateName: item.stateName,
      cases: item.cases,
    }));

  const monthlyTrend = monthList.map((month) => {
    const [year, monthNumber] = month.split('-');
    const cases = monthlyMap.get(month) ?? 0;
    return {
      month,
      label: `${MONTH_LABELS[Number(monthNumber) - 1]} ${year.slice(2)}`,
      cases: cases >= k ? cases : null,
      suppressed: cases > 0 && cases < k,
      noData: cases === 0,
    };
  });

  const ageBands = AGE_BANDS.map((band) => ({
    ageBand: band,
    cases: (ageMap.get(band) ?? 0) >= k ? ageMap.get(band) : null,
    suppressed: (ageMap.get(band) ?? 0) > 0 && (ageMap.get(band) ?? 0) < k,
  }));

  const sexSplit = VALID_SEXES.map((sex) => ({
    sex,
    cases: (sexMap.get(sex) ?? 0) >= k ? sexMap.get(sex) : null,
    suppressed: (sexMap.get(sex) ?? 0) > 0 && (sexMap.get(sex) ?? 0) < k,
  })).filter((item) => item.cases !== null || item.suppressed);

  const lastUpdated = ctx.aggregateDb
    .prepare(
      `SELECT MAX(updated_at) AS value FROM surveillance_aggregates
       WHERE period_month >= ? AND period_month <= ?`,
    )
    .get(monthList[0], monthList[monthList.length - 1])?.value;

  return {
    meta: {
      generatedAt: nowIso(),
      privacyThreshold: k,
      months,
      periodStart: monthList[0],
      periodEnd: monthList[monthList.length - 1],
      synthetic: true,
      filters,
    },
    summary: {
      totalCases,
      facilitiesReporting: safeFacilities.length,
      statesReporting: safeStates.length,
      lgasReporting: safeLgas.length,
      diseasesReporting: safeDiseases.length,
      suppressedCells,
      lastUpdated,
    },
    monthlyTrend,
    topDiseases,
    byState,
    byLga,
    ageBands,
    sexSplit,
    signals,
    suppressionCounts,
    privacyNote:
      'Every published chart cell meets the minimum cell threshold. Suppressed cells never include patient identifiers.',
  };
}

export function getAdminExportRows(ctx, rawFilters = {}) {
  const k = getPrivacyThreshold(ctx);
  const months = clampInt(rawFilters.months, 1, 24, 12);
  const filters = {
    stateCode: String(rawFilters.stateCode ?? '').trim() || null,
    lgaCode: String(rawFilters.lgaCode ?? '').trim() || null,
    diseaseCode: String(rawFilters.diseaseCode ?? '').trim().toUpperCase() || null,
    sex: String(rawFilters.sex ?? '').trim().toLowerCase() || null,
    ageBand: String(rawFilters.ageBand ?? '').trim() || null,
  };
  const { sql, params } = buildAdminQuery(filters, months);
  const rawRows = ctx.aggregateDb.prepare(sql).all(...params);
  const grouped = new Map();
  for (const row of rawRows) {
    const key = `${row.period_month}|${row.state_code}|${row.disease_code}`;
    addRawCount(grouped, key, row.disease_title, Number(row.cases), {
      periodMonth: row.period_month,
      state: row.state_name,
      diseaseCode: row.disease_code,
      diseaseTitle: row.disease_title,
    });
  }
  const groups = [...grouped.values()].sort(
    (a, b) =>
      a.periodMonth.localeCompare(b.periodMonth) ||
      a.state.localeCompare(b.state) ||
      b.cases - a.cases,
  );
  const safeGroups = groups.filter((row) => row.cases >= k);
  const suppressedCells = groups.length - safeGroups.length;
  return {
    threshold: k,
    suppressedCells,
    granularity: 'period_month_state_disease',
    rows: safeGroups.map((row) => ({
      periodMonth: row.periodMonth,
      state: row.state,
      diseaseCode: row.diseaseCode,
      diseaseTitle: row.diseaseTitle,
      cases: row.cases,
    })),
  };
}

export function getAdminContextCorrelations(ctx, rawFilters = {}) {
  const threshold = getSensitivePrivacyThreshold(ctx);
  const months = clampInt(rawFilters.months, 1, 24, 12);
  const monthList = lastNMonths(months);
  const quarters = [
    ...new Set(monthList.map((month) => quarterKey(month)).filter(Boolean)),
  ];
  const selectedDisease =
    String(rawFilters.diseaseCode ?? '').trim().toUpperCase() || null;

  if (!quarters.length) {
    return {
      meta: {
        threshold,
        months,
        periodStart: monthList[0],
        periodEnd: monthList[monthList.length - 1],
        quarters: [],
        grain: 'national_quarterly_context',
        geography: 'national only',
      },
      questions: CONTEXT_QUESTIONS,
      overall: {},
      selectedDisease: null,
      signals: [],
      privacyNote:
        'Consented context is aggregated nationally by quarter. Cells below the sensitive threshold are withheld.',
    };
  }

  const placeholders = quarters.map(() => '?').join(', ');
  const rows = ctx.aggregateDb
    .prepare(
      `SELECT
        disease_code,
        disease_title,
        question_key,
        answer_key,
        SUM(case_count) AS cases
       FROM correlation_aggregates
       WHERE period_quarter IN (${placeholders})
       GROUP BY disease_code, disease_title, question_key, answer_key`,
    )
    .all(...quarters);

  const overallMap = new Map();
  const diseaseMap = new Map();
  for (const row of rows) {
    const cases = Number(row.cases);
    if (!Number.isFinite(cases) || cases <= 0) continue;
    const answerKey = `${row.question_key}|${row.answer_key}`;
    if (row.disease_code === 'ALL') {
      overallMap.set(answerKey, (overallMap.get(answerKey) ?? 0) + cases);
    } else {
      const diseaseKey = `${row.disease_code}|${row.question_key}|${row.answer_key}`;
      const current = diseaseMap.get(diseaseKey);
      if (current) {
        current.cases += cases;
      } else {
        diseaseMap.set(diseaseKey, {
          diseaseCode: row.disease_code,
          diseaseTitle: row.disease_title,
          questionKey: row.question_key,
          answerKey: row.answer_key,
          cases,
        });
      }
    }
  }

  const questions = CONTEXT_QUESTIONS.map((question) => {
    const safeAnswers = [];
    let suppressedAnswers = 0;
    let safeTotal = 0;
    for (const answer of question.answers) {
      const cases = overallMap.get(`${question.key}|${answer.value}`) ?? 0;
      if (cases >= threshold) {
        safeAnswers.push({
          value: answer.value,
          label: answer.label,
          cases,
          share: 0,
        });
        safeTotal += cases;
      } else if (cases > 0) {
        suppressedAnswers += 1;
      }
    }
    for (const answer of safeAnswers) {
      answer.share = safeTotal
        ? Number((answer.cases / safeTotal).toFixed(4))
        : 0;
    }
    return {
      ...question,
      answers: safeAnswers,
      safeTotal,
      suppressedAnswers,
    };
  });
  const questionByKey = new Map(questions.map((question) => [question.key, question]));

  const rawDisease = new Map();
  for (const row of diseaseMap.values()) {
    if (!CONTEXT_QUESTION_MAP.has(row.questionKey)) continue;
    let disease = rawDisease.get(row.diseaseCode);
    if (!disease) {
      disease = {
        diseaseCode: row.diseaseCode,
        diseaseTitle: row.diseaseTitle,
        questions: {},
      };
      rawDisease.set(row.diseaseCode, disease);
    }
    if (!disease.questions[row.questionKey]) {
      disease.questions[row.questionKey] = [];
    }
    disease.questions[row.questionKey].push(row);
  }

  const byDisease = new Map();
  for (const disease of rawDisease.values()) {
    const questionsForDisease = {};
    for (const [questionKey, rawAnswers] of Object.entries(disease.questions)) {
      const questionDefinition = CONTEXT_QUESTION_MAP.get(questionKey);
      if (!questionDefinition) continue;
      const safeAnswers = [];
      let suppressedAnswers = 0;
      let safeTotal = 0;
      for (const row of rawAnswers.sort((a, b) => b.cases - a.cases)) {
        if (row.cases < threshold) {
          suppressedAnswers += 1;
          continue;
        }
        const answerDefinition = questionDefinition.answers.find(
          (answer) => answer.value === row.answerKey,
        );
        if (!answerDefinition) continue;
        safeAnswers.push({
          value: row.answerKey,
          label: answerDefinition.label,
          cases: row.cases,
          share: 0,
        });
        safeTotal += row.cases;
      }
      questionsForDisease[questionKey] = {
        answers: safeAnswers,
        safeTotal,
        suppressedAnswers,
      };
    }
    byDisease.set(disease.diseaseCode, {
      diseaseCode: disease.diseaseCode,
      diseaseTitle: disease.diseaseTitle,
      questions: questionsForDisease,
    });
  }

  for (const disease of byDisease.values()) {
    for (const [questionKey, distribution] of Object.entries(disease.questions)) {
      distribution.answers.sort((a, b) => b.cases - a.cases);
      for (const answer of distribution.answers) {
        answer.share = distribution.safeTotal
          ? Number((answer.cases / distribution.safeTotal).toFixed(4))
          : 0;
        const national = questionByKey
          .get(questionKey)
          ?.answers.find((item) => item.value === answer.value);
        answer.nationalShare = national?.share ?? null;
        answer.nationalCases = national?.cases ?? null;
        answer.differencePoints =
          national?.share !== undefined
            ? Number(((answer.share - national.share) * 100).toFixed(1))
            : null;
      }
    }
  }

  const signals = [];
  for (const disease of byDisease.values()) {
    for (const [questionKey, distribution] of Object.entries(disease.questions)) {
      const question = questionByKey.get(questionKey);
      if (!question) continue;
      if (distribution.suppressedAnswers > 0 || distribution.answers.length < 2) {
        continue;
      }
      for (const answer of distribution.answers) {
        if (answer.value === 'prefer_not_to_say') continue;
        if (answer.nationalShare === null || answer.nationalShare === undefined) {
          continue;
        }
        if (Math.abs(answer.differencePoints ?? 0) < 5) continue;
        signals.push({
          diseaseCode: disease.diseaseCode,
          diseaseTitle: disease.diseaseTitle,
          questionKey,
          questionLabel: question.label,
          answerKey: answer.value,
          answerLabel: answer.label,
          diseaseCases: answer.cases,
          diseaseTotal: distribution.safeTotal,
          diseaseShare: answer.share,
          nationalCases: answer.nationalCases,
          nationalShare: answer.nationalShare,
          differencePoints: answer.differencePoints,
          direction:
            (answer.differencePoints ?? 0) >= 0 ? 'higher' : 'lower',
        });
      }
    }
  }
  signals.sort(
    (a, b) =>
      Math.abs(b.differencePoints) - Math.abs(a.differencePoints) ||
      b.diseaseCases - a.diseaseCases,
  );

  const selected = selectedDisease ? byDisease.get(selectedDisease) : null;
  const selectedQuestions =
    selected && selectedDisease
      ? selectedDisease === 'ALL'
        ? null
        : selected.questions
      : null;

  return {
    meta: {
      threshold,
      months,
      periodStart: monthList[0],
      periodEnd: monthList[monthList.length - 1],
      quarters,
      grain: 'national_quarterly_context',
      geography: 'national only',
    },
    questions,
    selectedDisease: selected
      ? {
          diseaseCode: selected.diseaseCode,
          diseaseTitle: selected.diseaseTitle,
          questions: selectedQuestions ?? {},
        }
      : null,
    signals: signals.slice(0, 12),
    privacyNote:
      'Observed associations come from consented, enumerated context fields. They are unadjusted and not causal. Sensitive context is never geotagged, and every published answer cell meets k=10.',
  };
}

export function getAdminPrescriptionIntelligence(ctx, rawFilters = {}) {
  const threshold = getPrivacyThreshold(ctx);
  const months = clampInt(rawFilters.months, 1, 24, 12);
  const monthList = lastNMonths(months);
  const quarters = [
    ...new Set(monthList.map((month) => quarterKey(month)).filter(Boolean)),
  ];
  const requestedDisease =
    String(rawFilters.diseaseCode ?? '').trim().toUpperCase() || null;
  const requestedMedication =
    String(rawFilters.medicationCode ?? '').trim().toUpperCase() || null;

  const empty = {
    meta: {
      threshold,
      months,
      periodStart: monthList[0],
      periodEnd: monthList[monthList.length - 1],
      quarters,
      grain: 'national_quarterly_prescription',
      geography: 'national only',
      filters: {
        diseaseCode: requestedDisease,
        medicationCode: requestedMedication,
      },
    },
    summary: {
      safeCombinations: 0,
      medicationsObserved: 0,
      diagnosesCovered: 0,
      suppressedDemographyCells: 0,
    },
    combinations: [],
    selected: null,
    privacyNote:
      'Prescription aggregates are national only. Every published medication–disease–demography cell meets the minimum cell threshold.',
    analyticNote:
      'Encounter disposition is not clinical effectiveness. These unadjusted descriptive signals must not be used as prescribing guidance.',
  };
  if (!quarters.length) return empty;

  const placeholders = quarters.map(() => '?').join(', ');
  const rows = ctx.aggregateDb
    .prepare(
      `SELECT
        age_band,
        sex,
        disease_code,
        disease_title,
        medication_code,
        medication_name,
        medication_class,
        outcome_group,
        SUM(case_count) AS cases
       FROM prescription_aggregates
       WHERE period_quarter IN (${placeholders})
         AND outcome_group IN ('routine', 'escalated')
       GROUP BY
        age_band, sex, disease_code, disease_title, medication_code,
        medication_name, medication_class, outcome_group`,
    )
    .all(...quarters);

  const safeCell = (routine, escalated) => {
    const routineSafe = routine === 0 || routine >= threshold;
    const escalatedSafe = escalated === 0 || escalated >= threshold;
    return routineSafe && escalatedSafe && routine + escalated >= threshold;
  };
  const share = (part, total) =>
    total > 0 ? Number((part / total).toFixed(4)) : 0;

  const combinationMap = new Map();
  const diseaseBaselineMap = new Map();
  const demographyBaselineMap = new Map();
  for (const row of rows) {
    const cases = Number(row.cases);
    if (!Number.isFinite(cases) || cases <= 0) continue;
    const routine = row.outcome_group === 'routine' ? cases : 0;
    const escalated = row.outcome_group === 'escalated' ? cases : 0;

    const combinationKey = `${row.disease_code}|${row.medication_code}`;
    const combination = combinationMap.get(combinationKey) ?? {
      diseaseCode: row.disease_code,
      diseaseTitle: row.disease_title,
      medicationCode: row.medication_code,
      medicationName: row.medication_name,
      medicationClass: row.medication_class,
      routineCases: 0,
      escalatedCases: 0,
    };
    combination.routineCases += routine;
    combination.escalatedCases += escalated;
    combinationMap.set(combinationKey, combination);

    const diseaseBaseline = diseaseBaselineMap.get(row.disease_code) ?? {
      routine: 0,
      escalated: 0,
    };
    diseaseBaseline.routine += routine;
    diseaseBaseline.escalated += escalated;
    diseaseBaselineMap.set(row.disease_code, diseaseBaseline);

    const demographyKey = `${row.disease_code}|${row.age_band}|${row.sex}`;
    const demographyBaseline = demographyBaselineMap.get(demographyKey) ?? {
      routine: 0,
      escalated: 0,
    };
    demographyBaseline.routine += routine;
    demographyBaseline.escalated += escalated;
    demographyBaselineMap.set(demographyKey, demographyBaseline);
  }

  const diseaseBaselineShares = new Map();
  for (const [diseaseCode, baseline] of diseaseBaselineMap.entries()) {
    diseaseBaselineShares.set(
      diseaseCode,
      safeCell(baseline.routine, baseline.escalated)
        ? share(baseline.routine, baseline.routine + baseline.escalated)
        : null,
    );
  }

  const allSafeCombinations = [...combinationMap.values()]
    .filter((item) => safeCell(item.routineCases, item.escalatedCases))
    .map((item) => {
      const totalCases = item.routineCases + item.escalatedCases;
      const routineShare = share(item.routineCases, totalCases);
      const baselineShare = diseaseBaselineShares.get(item.diseaseCode) ?? null;
      return {
        ...item,
        totalCases,
        routineShare,
        baselineShare,
        differencePoints:
          baselineShare === null
            ? null
            : Number(((routineShare - baselineShare) * 100).toFixed(1)),
      };
    })
    .sort((a, b) => b.totalCases - a.totalCases);

  const combinations = requestedDisease
    ? allSafeCombinations.filter((item) => item.diseaseCode === requestedDisease)
    : allSafeCombinations;

  let selected =
    (requestedMedication
      ? allSafeCombinations.find(
          (item) =>
            item.medicationCode === requestedMedication &&
            (!requestedDisease || item.diseaseCode === requestedDisease),
        )
      : null) ??
    (requestedDisease
      ? combinations[0] ?? null
      : allSafeCombinations[0] ?? null);

  if (requestedMedication && selected && selected.medicationCode !== requestedMedication) {
    selected = null;
  }

  if (!selected) {
    return {
      ...empty,
      summary: {
        safeCombinations: combinations.length,
        medicationsObserved: new Set(combinations.map((item) => item.medicationCode)).size,
        diagnosesCovered: new Set(combinations.map((item) => item.diseaseCode)).size,
        suppressedDemographyCells: 0,
      },
      combinations,
    };
  }

  const demographyMap = new Map();
  for (const row of rows) {
    if (
      row.disease_code !== selected.diseaseCode ||
      row.medication_code !== selected.medicationCode
    ) {
      continue;
    }
    const cases = Number(row.cases);
    if (!Number.isFinite(cases) || cases <= 0) continue;
    const key = `${row.age_band}|${row.sex}`;
    const current = demographyMap.get(key) ?? {
      ageBand: row.age_band,
      sex: row.sex,
      routineCases: 0,
      escalatedCases: 0,
    };
    if (row.outcome_group === 'routine') current.routineCases += cases;
    if (row.outcome_group === 'escalated') current.escalatedCases += cases;
    demographyMap.set(key, current);
  }

  const demography = [];
  let suppressedDemographyCells = 0;
  for (const item of demographyMap.values()) {
    if (!safeCell(item.routineCases, item.escalatedCases)) {
      suppressedDemographyCells += 1;
      continue;
    }
    const totalCases = item.routineCases + item.escalatedCases;
    const routineShare = share(item.routineCases, totalCases);
    const baseline = demographyBaselineMap.get(
      `${selected.diseaseCode}|${item.ageBand}|${item.sex}`,
    );
    const baselineShare =
      baseline && safeCell(baseline.routine, baseline.escalated)
        ? share(baseline.routine, baseline.routine + baseline.escalated)
        : null;
    demography.push({
      ...item,
      totalCases,
      routineShare,
      baselineShare,
      differencePoints:
        baselineShare === null
          ? null
          : Number(((routineShare - baselineShare) * 100).toFixed(1)),
    });
  }
  const ageOrder = new Map(AGE_BANDS.map((band, index) => [band, index]));
  const sexOrder = new Map(VALID_SEXES.map((sex, index) => [sex, index]));
  demography.sort(
    (a, b) =>
      (ageOrder.get(a.ageBand) ?? 99) - (ageOrder.get(b.ageBand) ?? 99) ||
      (sexOrder.get(a.sex) ?? 99) - (sexOrder.get(b.sex) ?? 99),
  );

  return {
    meta: {
      ...empty.meta,
      filters: {
        diseaseCode: selected.diseaseCode,
        medicationCode: selected.medicationCode,
      },
    },
    summary: {
      safeCombinations: combinations.length,
      medicationsObserved: new Set(combinations.map((item) => item.medicationCode)).size,
      diagnosesCovered: new Set(combinations.map((item) => item.diseaseCode)).size,
      suppressedDemographyCells,
    },
    combinations,
    selected: {
      diseaseCode: selected.diseaseCode,
      diseaseTitle: selected.diseaseTitle,
      medicationCode: selected.medicationCode,
      medicationName: selected.medicationName,
      medicationClass: selected.medicationClass,
      routineCases: selected.routineCases,
      escalatedCases: selected.escalatedCases,
      totalCases: selected.totalCases,
      routineShare: selected.routineShare,
      demography,
      suppressedDemographyCells,
    },
    privacyNote:
      'Prescription aggregates are national only; no patient, facility, state, LGA or exact encounter date is stored in this aggregate table. Every published cell meets the k=5 threshold.',
    analyticNote:
      'Encounter disposition (treated vs admitted, referred or died) is not clinical effectiveness. Patients differ by severity, comorbidity, adherence and co-prescribing. These are unadjusted, descriptive signals—not causal findings or prescribing guidance.',
  };
}

export function getFacilityOverview(ctx, facilityId) {
  const facility = getFacility(ctx, facilityId);
  if (!facility) return null;
  const currentMonth = new Date().toISOString().slice(0, 7);

  const totalPatients = ctx.facilityDb
    .prepare('SELECT COUNT(*) AS count FROM patients WHERE facility_id = ?')
    .get(facilityId).count;
  const totalEncounters = ctx.facilityDb
    .prepare('SELECT COUNT(*) AS count FROM encounters WHERE facility_id = ?')
    .get(facilityId).count;
  const thisMonthEncounters = ctx.facilityDb
    .prepare(
      `SELECT COUNT(*) AS count FROM encounters
       WHERE facility_id = ? AND substr(encounter_date, 1, 7) = ?`,
    )
    .get(facilityId, currentMonth).count;
  const mappingStats = ctx.facilityDb
    .prepare(
      `SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN d.mapping_confidence >= 0.72 THEN 1 ELSE 0 END) AS intuitive
       FROM encounter_diagnoses d
       JOIN encounters e ON e.id = d.encounter_id
       WHERE e.facility_id = ?`,
    )
    .get(facilityId);
  const mappingRate = mappingStats.total
    ? Math.round((Number(mappingStats.intuitive) / mappingStats.total) * 100)
    : 100;
  const encountersWithPrescriptions = ctx.facilityDb
    .prepare(
      `SELECT COUNT(DISTINCT encounter_id) AS count
       FROM prescriptions
       WHERE facility_id = ?`,
    )
    .get(facilityId).count;
  const documentedPrescriptionDecisions = ctx.facilityDb
    .prepare(
      `SELECT COUNT(*) AS count
       FROM encounter_prescription_status s
       JOIN encounters e ON e.id = s.encounter_id
       WHERE e.facility_id = ? AND s.status IN ('prescribed', 'none')`,
    )
    .get(facilityId).count;
  const prescriptionDocumentationRate = totalEncounters
    ? Math.round((Number(documentedPrescriptionDecisions) / totalEncounters) * 100)
    : 0;

  const topDiseases = ctx.facilityDb
    .prepare(
      `SELECT
        d.icd11_code AS code,
        d.icd11_title AS title,
        COUNT(*) AS cases
       FROM encounter_diagnoses d
       JOIN encounters e ON e.id = d.encounter_id
       WHERE e.facility_id = ?
       GROUP BY d.icd11_code, d.icd11_title
       ORDER BY cases DESC
       LIMIT 6`,
    )
    .all(facilityId);

  const monthRows = ctx.facilityDb
    .prepare(
      `SELECT substr(encounter_date, 1, 7) AS month, COUNT(*) AS cases
       FROM encounters
       WHERE facility_id = ?
       GROUP BY month
       ORDER BY month ASC`,
    )
    .all(facilityId);
  const monthLookup = new Map(monthRows.map((row) => [row.month, row.cases]));
  const trendMonths = lastNMonths(12);
  const monthlyTrend = trendMonths.map((month) => ({
    month,
    label: `${MONTH_LABELS[Number(month.slice(5)) - 1]} ${month.slice(2, 4)}`,
    cases: monthLookup.get(month) ?? 0,
  }));

  const recentEncounters = ctx.facilityDb
    .prepare(
      `SELECT
        e.id,
        e.encounter_date AS encounterDate,
        e.source,
        e.outcome,
        p.hospital_number AS hospitalNumber,
        p.full_name AS patientName,
        p.age_years AS ageYears,
        p.sex,
        d.icd11_code AS icd11Code,
        d.icd11_title AS icd11Title,
        d.original_text AS originalText,
        d.mapping_method AS mappingMethod,
        d.mapping_confidence AS mappingConfidence,
        (SELECT group_concat(pr.medication_name, ' · ')
           FROM prescriptions pr
          WHERE pr.encounter_id = e.id) AS prescriptionSummary,
        (SELECT COUNT(*)
           FROM prescriptions pr
          WHERE pr.encounter_id = e.id) AS prescriptionCount
       FROM encounters e
       JOIN patients p ON p.id = e.patient_id
       JOIN encounter_diagnoses d ON d.encounter_id = e.id
       WHERE e.facility_id = ?
       ORDER BY e.encounter_date DESC, e.created_at DESC
       LIMIT 12`,
    )
    .all(facilityId);

  const sourceMix = ctx.facilityDb
    .prepare(
      `SELECT source, COUNT(*) AS cases
       FROM encounters WHERE facility_id = ?
       GROUP BY source ORDER BY cases DESC`,
    )
    .all(facilityId);

  const recentImports = ctx.facilityDb
    .prepare(
      `SELECT
        id, source, file_label AS fileLabel, total_rows AS totalRows,
        accepted_rows AS acceptedRows, rejected_rows AS rejectedRows,
        mapped_rows AS mappedRows, created_at AS createdAt
       FROM import_jobs
       WHERE facility_id = ?
       ORDER BY created_at DESC
       LIMIT 5`,
    )
    .all(facilityId);

  const recentSyncs = ctx.facilityDb
    .prepare(
      `SELECT
        id, source, record_count AS recordCount,
        accepted_count AS acceptedCount, rejected_count AS rejectedCount,
        status, received_at AS receivedAt
       FROM sync_batches
       WHERE facility_id = ?
       ORDER BY received_at DESC
       LIMIT 8`,
    )
    .all(facilityId);

  return {
    facility,
    stats: {
      totalPatients,
      totalEncounters,
      thisMonthEncounters,
      mappingRate,
      encountersWithPrescriptions,
      prescriptionDocumentationRate,
    },
    topDiseases,
    monthlyTrend,
    recentEncounters,
    sourceMix,
    recentImports,
    recentSyncs,
  };
}

export function getFacilityPatients(ctx, facilityId, rawQuery = {}) {
  const facility = getFacility(ctx, facilityId);
  if (!facility) return null;
  const search = String(rawQuery.search ?? '').trim();
  const limit = clampInt(rawQuery.limit, 1, 100, 40);
  const pattern = `%${search}%`;
  const params = [facilityId];
  let where = 'WHERE p.facility_id = ?';
  if (search) {
    where += ' AND (p.full_name LIKE ? OR p.hospital_number LIKE ?)';
    params.push(pattern, pattern);
  }

  const rows = ctx.facilityDb
    .prepare(
      `SELECT
        p.id,
        p.hospital_number AS hospitalNumber,
        p.full_name AS fullName,
        p.age_years AS ageYears,
        p.sex,
        p.state_name AS stateName,
        p.lga_name AS lgaName,
        p.ward,
        p.updated_at AS updatedAt,
        (SELECT e.encounter_date FROM encounters e
          WHERE e.patient_id = p.id
          ORDER BY e.encounter_date DESC, e.created_at DESC LIMIT 1) AS lastVisit,
        (SELECT d.icd11_code FROM encounter_diagnoses d
          JOIN encounters e ON e.id = d.encounter_id
          WHERE e.patient_id = p.id
          ORDER BY e.encounter_date DESC, e.created_at DESC LIMIT 1) AS latestIcd11Code,
        (SELECT d.icd11_title FROM encounter_diagnoses d
          JOIN encounters e ON e.id = d.encounter_id
          WHERE e.patient_id = p.id
          ORDER BY e.encounter_date DESC, e.created_at DESC LIMIT 1) AS latestIcd11Title,
        (SELECT pr.medication_name FROM prescriptions pr
          JOIN encounters e ON e.id = pr.encounter_id
          WHERE e.patient_id = p.id
          ORDER BY e.encounter_date DESC, pr.created_at DESC LIMIT 1) AS latestPrescription,
        (SELECT COUNT(*) FROM prescriptions pr
          JOIN encounters e ON e.id = pr.encounter_id
          WHERE e.patient_id = p.id) AS prescriptionCount
       FROM patients p
       ${where}
       ORDER BY p.updated_at DESC
       LIMIT ?`,
    )
    .all(...params, limit);

  const total = ctx.facilityDb
    .prepare('SELECT COUNT(*) AS count FROM patients WHERE facility_id = ?')
    .get(facilityId).count;

  return { facility, patients: rows, total };
}

export function getFacilityPrescriptionHistory(ctx, facilityId, rawQuery = {}) {
  const facility = getFacility(ctx, facilityId);
  if (!facility) return null;
  const search = String(rawQuery.search ?? '').trim();
  const limit = clampInt(rawQuery.limit, 1, 200, 80);
  const pattern = `%${search}%`;
  const params = [facilityId];
  let where = 'WHERE pr.facility_id = ?';
  if (search) {
    where += ` AND (
      p.full_name LIKE ? OR
      p.hospital_number LIKE ? OR
      pr.medication_name LIKE ? OR
      pr.medication_class LIKE ? OR
      pr.diagnosis_title LIKE ? OR
      pr.diagnosis_code LIKE ?
    )`;
    params.push(pattern, pattern, pattern, pattern, pattern, pattern);
  }

  const history = ctx.facilityDb
    .prepare(
      `SELECT
        pr.id,
        pr.encounter_id AS encounterId,
        p.full_name AS patientName,
        p.hospital_number AS hospitalNumber,
        p.age_years AS ageYears,
        p.sex,
        e.encounter_date AS encounterDate,
        e.outcome,
        pr.diagnosis_code AS diagnosisCode,
        pr.diagnosis_title AS diagnosisTitle,
        pr.medication_code AS medicationCode,
        pr.medication_name AS medicationName,
        pr.medication_class AS medicationClass,
        pr.dose,
        pr.frequency,
        pr.route,
        pr.duration_days AS durationDays,
        pr.quantity
       FROM prescriptions pr
       JOIN encounters e ON e.id = pr.encounter_id
       JOIN patients p ON p.id = e.patient_id
       ${where}
       ORDER BY e.encounter_date DESC, pr.created_at DESC
       LIMIT ?`,
    )
    .all(...params, limit);

  const total = ctx.facilityDb
    .prepare(
      `SELECT COUNT(*) AS count
       FROM prescriptions pr
       JOIN encounters e ON e.id = pr.encounter_id
       JOIN patients p ON p.id = e.patient_id
       ${where}`,
    )
    .get(...params).count;

  const totalPrescriptionItems = ctx.facilityDb
    .prepare('SELECT COUNT(*) AS count FROM prescriptions WHERE facility_id = ?')
    .get(facilityId).count;
  const totalEncounters = ctx.facilityDb
    .prepare('SELECT COUNT(*) AS count FROM encounters WHERE facility_id = ?')
    .get(facilityId).count;
  const statusRows = ctx.facilityDb
    .prepare(
      `SELECT s.status, COUNT(*) AS count
       FROM encounter_prescription_status s
       JOIN encounters e ON e.id = s.encounter_id
       WHERE e.facility_id = ?
       GROUP BY s.status`,
    )
    .all(facilityId);
  const statusMap = new Map(statusRows.map((row) => [row.status, Number(row.count)]));
  const encountersWithPrescriptions = statusMap.get('prescribed') ?? 0;
  const encountersWithoutMedication = statusMap.get('none') ?? 0;
  const encountersNotRecorded = Math.max(
    0,
    totalEncounters - encountersWithPrescriptions - encountersWithoutMedication,
  );
  const documentationRate = totalEncounters
    ? Math.round(
        ((encountersWithPrescriptions + encountersWithoutMedication) /
          totalEncounters) *
          100,
      )
    : 0;

  return {
    facility,
    summary: {
      totalPrescriptionItems,
      encountersWithPrescriptions,
      encountersWithoutMedication,
      encountersNotRecorded,
      totalEncounters,
      documentationRate,
    },
    history,
    total,
  };
}
