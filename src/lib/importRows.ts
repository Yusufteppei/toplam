import type {
  EncounterPayload,
  Facility,
  ImportRow,
  Sex,
} from '../types';
import {
  CONTEXT_QUESTIONS,
  normalizeConsent,
  normalizeContextAnswer,
} from './context';
import { getIcd11ByCode, resolveDiagnosisLocal } from './icd11';
import { findLga, findState } from './locations';
import { resolveMedicationLocal } from './medications';

export interface RawImportRow {
  rowNumber: number;
  facilityCode?: unknown;
  hospitalNumber?: unknown;
  patientName?: unknown;
  dateOfBirth?: unknown;
  ageYears?: unknown;
  sex?: unknown;
  stateName?: unknown;
  lgaName?: unknown;
  ward?: unknown;
  phone?: unknown;
  encounterDate?: unknown;
  diseaseText?: unknown;
  icd11Code?: unknown;
  outcome?: unknown;
  medicationText?: unknown;
  medicationDose?: unknown;
  medicationFrequency?: unknown;
  medicationDurationDays?: unknown;
  noMedication?: unknown;
  noMedicationReason?: unknown;
  consent_for_context?: unknown;
  tobacco_use?: unknown;
  alcohol_use?: unknown;
  last_exercise?: unknown;
  last_intercourse?: unknown;
  recent_new_partner?: unknown;
  sleep_hours?: unknown;
  rawText?: string;
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function toIsoDateParts(year: number, month: number, day: number): string | null {
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) {
    return null;
  }
  const fullYear = year < 100 ? (year > 40 ? 1900 + year : 2000 + year) : year;
  if (fullYear < 1900 || fullYear > 2200 || month < 1 || month > 12) return null;
  const test = new Date(Date.UTC(fullYear, month - 1, day));
  if (
    test.getUTCFullYear() !== fullYear ||
    test.getUTCMonth() !== month - 1 ||
    test.getUTCDate() !== day
  ) {
    return null;
  }
  return `${fullYear}-${pad(month)}-${pad(day)}`;
}

export function parseFlexibleDate(value: unknown): string | null {
  if (!value) return null;
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(
      value.getDate(),
    )}`;
  }
  if (typeof value === 'number' && value > 20000 && value < 80000) {
    const date = new Date(Date.UTC(1899, 11, 30) + Math.round(value) * 86400000);
    return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(
      date.getUTCDate(),
    )}`;
  }
  const text = String(value).trim();
  if (!text) return null;

  const iso = text.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (iso) {
    return toIsoDateParts(Number(iso[1]), Number(iso[2]), Number(iso[3]));
  }

  const numeric = text.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/);
  if (numeric) {
    const first = Number(numeric[1]);
    const second = Number(numeric[2]);
    const year = Number(numeric[3]);
    // Nigerian records conventionally use day/month/year.
    if (first > 12 || second <= 12) {
      return toIsoDateParts(year, second, first);
    }
    return toIsoDateParts(year, first, second);
  }

  const monthNames =
    /^(\d{1,2})\s+([A-Za-z]{3,9})\s+(\d{2,4})$/.exec(text) ??
    /^([A-Za-z]{3,9})\s+(\d{1,2}),?\s+(\d{2,4})$/.exec(text);
  if (monthNames) {
    const months = [
      'jan', 'feb', 'mar', 'apr', 'may', 'jun',
      'jul', 'aug', 'sep', 'oct', 'nov', 'dec',
    ];
    if (/^\d/.test(monthNames[1])) {
      const month = months.indexOf(monthNames[2].slice(0, 3).toLowerCase()) + 1;
      return toIsoDateParts(Number(monthNames[3]), month, Number(monthNames[1]));
    }
    const month = months.indexOf(monthNames[1].slice(0, 3).toLowerCase()) + 1;
    return toIsoDateParts(Number(monthNames[3]), month, Number(monthNames[2]));
  }

  const parsed = new Date(text);
  if (Number.isNaN(parsed.getTime())) return null;
  return `${parsed.getUTCFullYear()}-${pad(parsed.getUTCMonth() + 1)}-${pad(
    parsed.getUTCDate(),
  )}`;
}

function ageAtDate(dateOfBirth: string, reference: string): number | null {
  const dob = new Date(`${dateOfBirth}T00:00:00Z`);
  const ref = new Date(`${reference}T00:00:00Z`);
  if (Number.isNaN(dob.getTime()) || Number.isNaN(ref.getTime()) || dob > ref) {
    return null;
  }
  let age = ref.getUTCFullYear() - dob.getUTCFullYear();
  const monthDelta = ref.getUTCMonth() - dob.getUTCMonth();
  if (
    monthDelta < 0 ||
    (monthDelta === 0 && ref.getUTCDate() < dob.getUTCDate())
  ) {
    age -= 1;
  }
  return Math.max(age, 0);
}

export function normalizeSexValue(value: unknown): Sex {
  const text = String(value ?? '').trim().toLowerCase();
  const compact = text.replace(/[^a-z]/g, '');
  if (['f', 'ff', 'female', 'woman', 'girl'].includes(compact)) return 'female';
  if (['m', 'mm', 'male', 'man', 'boy'].includes(compact)) return 'male';
  if (['other', 'nonbinary'].includes(compact)) return 'other';
  if (['unknown', 'u', 'unspecified', 'unclassified'].includes(compact)) return 'unknown';
  return 'unknown';
}

function cleanText(value: unknown): string {
  return String(value ?? '')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanOcrCell(value: unknown): string {
  return cleanText(value)
    .replace(/^[|_=~]+|[|_=~]+$/g, '')
    .replace(/\s*\|\s*/g, ' ')
    .trim();
}

function parseAge(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const match = String(value).match(/\d{1,3}/);
  if (!match) return null;
  const age = Number(match[0]);
  return age >= 0 && age <= 130 ? age : null;
}

function extractDiseaseCode(value: string): string | null {
  const match = value.trim().match(/^([A-Za-z0-9]{2,5}(?:\.[A-Za-z0-9]{1,3})?)/);
  if (!match) return null;
  return getIcd11ByCode(match[1])?.code ?? null;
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

export function createImportRow(
  raw: RawImportRow,
  facility: Facility,
  source: 'excel' | 'ocr' | 'csv',
): ImportRow {
  const issues: string[] = [];
  const warnings: string[] = [];

  const facilityCode = cleanOcrCell(raw.facilityCode).toUpperCase();
  if (facilityCode && facilityCode !== facility.code.toUpperCase()) {
    issues.push(
      `Facility code "${facilityCode}" does not match the active facility (${facility.code}).`,
    );
  }

  let hospitalNumber = cleanOcrCell(raw.hospitalNumber);
  let patientName = cleanOcrCell(raw.patientName);
  const sexRaw = cleanOcrCell(raw.sex);
  const sex = normalizeSexValue(sexRaw);
  const stateRaw = cleanOcrCell(raw.stateName);
  const lgaRaw = cleanOcrCell(raw.lgaName);
  const ward = cleanOcrCell(raw.ward);
  const phone = cleanOcrCell(raw.phone).replace(/[^\d+]/g, '');
  const encounterDate = parseFlexibleDate(raw.encounterDate);
  const dateOfBirth = parseFlexibleDate(raw.dateOfBirth);
  let ageYears = parseAge(raw.ageYears);
  if (ageYears === null && dateOfBirth && encounterDate) {
    ageYears = ageAtDate(dateOfBirth, encounterDate);
  }
  if (ageYears === null && dateOfBirth) {
    ageYears = ageAtDate(dateOfBirth, new Date().toISOString().slice(0, 10));
  }

  const diseaseText = cleanOcrCell(raw.diseaseText);
  const suppliedCode = cleanOcrCell(raw.icd11Code);
  let icdEntry = suppliedCode ? getIcd11ByCode(suppliedCode) : null;
  if (!icdEntry && suppliedCode && diseaseText) {
    const embedded = extractDiseaseCode(suppliedCode);
    if (embedded) icdEntry = getIcd11ByCode(embedded);
  }

  let mappingMethod = icdEntry ? 'icd11_code' : 'unmapped';
  let mappingConfidence = icdEntry ? 1 : 0;

  if (!icdEntry && diseaseText) {
    const resolution = resolveDiagnosisLocal(diseaseText);
    if (resolution.matched && resolution.entry) {
      icdEntry = resolution.entry;
      mappingMethod = resolution.method;
      mappingConfidence = resolution.confidence;
    }
  }
  if (suppliedCode && diseaseText && !getIcd11ByCode(suppliedCode)) {
    warnings.push('The supplied ICD-11 code was not recognised; mapped from the diagnosis text instead.');
  }

  if (!hospitalNumber) {
    issues.push('Hospital number is missing.');
  }
  if (!patientName) {
    issues.push('Patient name is missing.');
  }
  if (sex === 'unknown' && !['unknown', 'u', 'unspecified'].includes(sexRaw.toLowerCase())) {
    issues.push('Sex is missing or not recognised.');
  }
  if (ageYears === null) {
    issues.push('A valid age or date of birth is required.');
  }
  if (!encounterDate) {
    issues.push('Encounter date is missing or invalid.');
  } else if (encounterDate > new Date().toISOString().slice(0, 10)) {
    issues.push('Encounter date cannot be in the future.');
  }

  const state = findState(stateRaw);
  let lga = state ? findLga(state.id, lgaRaw) : null;
  if (!state) {
    if (!stateRaw) {
      issues.push('State is missing.');
    } else {
      issues.push(`State "${stateRaw}" could not be matched to a Nigerian state.`);
    }
  } else if (!lga) {
    if (!lgaRaw) {
      issues.push('Local government area is missing.');
    } else {
      issues.push(`LGA "${lgaRaw}" was not found in ${state.name}.`);
    }
  }

  if (stateRaw && state && lgaRaw && lga && stateRaw !== state.name) {
    warnings.push(`Matched state "${stateRaw}" to ${state.name}.`);
  }
  if (lgaRaw && lga && lgaRaw.toLowerCase() !== lga.name.toLowerCase()) {
    warnings.push(`Matched LGA "${lgaRaw}" to ${lga.name}.`);
  }

  if (!diseaseText && !icdEntry) {
    issues.push('Diagnosis text is missing.');
  } else if (!icdEntry) {
    issues.push('Diagnosis could not be mapped to the configured ICD-11 catalog.');
  }

  if (mappingConfidence > 0 && mappingConfidence < 0.9 && mappingMethod.startsWith('fuzzy')) {
    warnings.push(
      `Low-confidence ICD-11 mapping (${Math.round(mappingConfidence * 100)}%). Review before commit.`,
    );
  }

  let outcome = cleanText(raw.outcome).toLowerCase() || 'treated';
  if (!VALID_OUTCOMES.includes(outcome)) {
    warnings.push(`Outcome "${outcome}" was normalised to "treated".`);
    outcome = 'treated';
  }

  const noMedicationRaw = cleanText(raw.noMedication).toLowerCase();
  const noMedication = ['yes', 'true', '1', 'y'].includes(noMedicationRaw);
  const noMedicationReasonRaw = cleanText(raw.noMedicationReason).toLowerCase();
  const noMedicationReason = VALID_NO_MEDICATION_REASONS.includes(noMedicationReasonRaw)
    ? noMedicationReasonRaw
    : '';
  const medicationText = cleanOcrCell(raw.medicationText);
  const medicationDose = cleanText(raw.medicationDose);
  const medicationFrequency = cleanText(raw.medicationFrequency);
  const parsedDuration = parseAge(raw.medicationDurationDays);
  const medicationDuration =
    parsedDuration !== null && parsedDuration >= 0 && parsedDuration <= 365
      ? parsedDuration
      : null;
  const medications: ImportRow['medications'] = [];
  if (!noMedication && medicationText) {
    const names = medicationText
      .split(/[;|]/)
      .map((item) => cleanOcrCell(item))
      .filter(Boolean);
    for (const name of names) {
      const medication = resolveMedicationLocal(name);
      if (!medication) {
        issues.push(
          `Medication "${name}" could not be mapped to the Toplam medication catalogue.`,
        );
        continue;
      }
      if (medications.some((item) => item.medicationCode === medication.code)) {
        continue;
      }
      medications.push({
        medicationCode: medication.code,
        medicationName: medication.name,
        dose: medicationDose || medication.defaultDose,
        frequency: medicationFrequency || medication.defaultFrequency,
        route: medication.route,
        durationDays: medicationDuration ?? medication.defaultDurationDays,
      });
    }
  } else if (!noMedication) {
    warnings.push(
      'No medication or no_medication flag was recorded for this encounter.',
    );
  }

  const contextConsent = normalizeConsent(raw.consent_for_context);
  const context: Record<string, string> = {};
  const rawContextValues = CONTEXT_QUESTIONS.map((question) => ({
    question,
    value: cleanOcrCell(raw[question.key as keyof RawImportRow]),
  })).filter((entry) => entry.value);
  if (rawContextValues.length && !contextConsent) {
    warnings.push(
      'Context answers were ignored because consent_for_context is not marked yes.',
    );
  } else if (contextConsent) {
    for (const { question, value } of rawContextValues) {
      if (question.minAge > 0 && (ageYears ?? 0) < question.minAge) {
        warnings.push(
          `${question.label} was ignored because it is restricted to patients aged ${question.minAge}+.`,
        );
        continue;
      }
      const answer = normalizeContextAnswer(question.key, value);
      if (answer) {
        context[question.key] = answer;
      } else {
        warnings.push(
          `${question.label} answer "${value}" was not recognised and was ignored.`,
        );
      }
    }
  }

  const hasIssues = issues.length > 0;
  return {
    id: `row_${source}_${raw.rowNumber}_${Math.random().toString(36).slice(2, 8)}`,
    rowNumber: raw.rowNumber,
    include: !hasIssues,
    includeInImport: !hasIssues,
    hospitalNumber,
    patientName,
    dateOfBirth: dateOfBirth ?? '',
    ageYears,
    sex,
    stateName: state?.name ?? stateRaw,
    stateCode: state?.id ?? '',
    lgaName: lga?.name ?? lgaRaw,
    lgaCode: lga?.id ?? '',
    ward,
    phone,
    encounterDate: encounterDate ?? '',
    diseaseText: diseaseText || icdEntry?.title || '',
    icd11Code: icdEntry?.code ?? '',
    icd11Title: icdEntry?.title ?? '',
    mappingMethod,
    mappingConfidence,
    outcome,
    medicationText,
    medications,
    noMedication,
    noMedicationReason,
    contextConsent,
    context,
    issues,
    warnings,
    rawText: raw.rawText,
  };
}

export function applyMappingToRow(
  row: ImportRow,
  code: string,
  title: string,
): ImportRow {
  const remainingIssues = row.issues.filter(
    (issue) =>
      !issue.toLowerCase().includes('diagnosis') &&
      !issue.toLowerCase().includes('icd-11'),
  );
  return {
    ...row,
    icd11Code: code,
    icd11Title: title,
    mappingMethod: 'manual_review',
    mappingConfidence: 1,
    issues: remainingIssues,
    include: remainingIssues.length === 0,
    includeInImport: remainingIssues.length === 0,
  };
}

export function toEncounterPayload(
  row: ImportRow,
  source = 'excel',
): EncounterPayload {
  return {
    patient: {
      hospitalNumber: row.hospitalNumber.trim(),
      fullName: row.patientName.trim(),
      dateOfBirth: row.dateOfBirth || undefined,
      ageYears: row.ageYears ?? 0,
      sex: row.sex,
      phone: row.phone || undefined,
      stateCode: row.stateCode,
      stateName: row.stateName,
      lgaCode: row.lgaCode,
      lgaName: row.lgaName,
      ward: row.ward || undefined,
    },
    encounter: {
      encounterDate: row.encounterDate,
      outcome: row.outcome || 'treated',
      source,
    },
    diagnoses: [
      {
        originalText: row.diseaseText || row.icd11Title,
        icd11Code: row.icd11Code,
      },
    ],
    prescriptions: row.medications.map((medication) => ({
      medicationCode: medication.medicationCode,
      diagnosisCode: row.icd11Code || undefined,
      dose: medication.dose,
      frequency: medication.frequency,
      route: medication.route,
      durationDays: medication.durationDays,
    })),
    noMedication: row.noMedication,
    noMedicationReason: row.noMedicationReason || undefined,
    contextConsent: row.contextConsent,
    context: row.context,
  };
}

export function describeRowIssues(row: ImportRow): string {
  return row.issues.join(' · ');
}

export function createBlankImportRow(rowNumber: number): ImportRow {
  return {
    id: `blank_${rowNumber}`,
    rowNumber,
    include: false,
    includeInImport: false,
    hospitalNumber: '',
    patientName: '',
    dateOfBirth: '',
    ageYears: null,
    sex: 'unknown',
    stateName: '',
    stateCode: '',
    lgaName: '',
    lgaCode: '',
    ward: '',
    phone: '',
    encounterDate: '',
    diseaseText: '',
    icd11Code: '',
    icd11Title: '',
    mappingMethod: 'unmapped',
    mappingConfidence: 0,
    outcome: 'treated',
    medicationText: '',
    medications: [],
    noMedication: false,
    noMedicationReason: '',
    contextConsent: false,
    context: {},
    issues: ['Row is incomplete.'],
    warnings: [],
  };
}
