import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  getAdminExportRows,
  getAdminContextCorrelations,
  getAdminOverview,
  getAdminPrescriptionIntelligence,
  getFacilityOverview,
  getFacilityPrescriptionHistory,
  openDatabases,
  recordBatch,
  recordEncounter,
  registerFacility,
  rebuildAggregates,
} from './db.mjs';
import { resolveDiagnosis } from './icd11.mjs';
import { resolveLocation } from './locations.mjs';
import { getAgeBand, sanitizeAggregateCells } from './privacy.mjs';

function createTestContext() {
  const directory = mkdtempSync(join(tmpdir(), 'toplam-test-'));
  const ctx = openDatabases(directory);
  const lagos = resolveLocation({ stateName: 'Lagos', lgaName: 'Mushin' });
  const facility = registerFacility(ctx, {
    id: 'fac_test',
    code: 'TEST-LAG',
    name: 'Test Teaching Hospital',
    facilityType: 'Tertiary hospital',
    ownership: 'Federal',
    stateCode: lagos.stateCode,
    stateName: lagos.stateName,
    lgaCode: lagos.lgaCode,
    lgaName: lagos.lgaName,
  });
  return {
    directory,
    ctx,
    facility,
    cleanup() {
      ctx.close();
      rmSync(directory, { recursive: true, force: true });
    },
  };
}

function encounterPayload(index, overrides = {}) {
  return {
    patient: {
      hospitalNumber: `HN-${index}`,
      fullName: `Synthetic Patient ${index}`,
      ageYears: 34,
      sex: 'female',
      stateCode: 'NG-LAG',
      stateName: 'Lagos',
      lgaCode: 'NG-LAG-MUS',
      lgaName: 'Mushin',
    },
    encounter: {
      encounterDate: new Date().toISOString().slice(0, 10),
      outcome: 'treated',
      source: 'manual',
    },
    diagnoses: [
      {
        originalText: 'high BP',
        icd11Code: 'BA00',
      },
    ],
    ...overrides,
  };
}

test('ICD-11 resolver normalises local terms and misspellings', () => {
  assert.equal(resolveDiagnosis('high BP').entry?.code, 'BA00');
  assert.equal(resolveDiagnosis('maleria').entry?.code, '1F40');
  assert.equal(resolveDiagnosis('pulmonary TB').entry?.code, '1B10');
  assert.equal(resolveDiagnosis('SCD').entry?.code, '3A51');
  assert.equal(resolveDiagnosis('Lassa fever').entry?.code, '1D61.2');
  assert.equal(resolveDiagnosis('RA01.0').method, 'icd11_code');
  assert.equal(resolveDiagnosis('unclassified administrative note').matched, false);
});

test('Nigerian location resolution handles aliases and invalid LGAs', () => {
  const fct = resolveLocation({ stateName: 'Abuja', lgaName: 'Bwari' });
  assert.equal(fct.stateName, 'FCT');
  assert.equal(fct.lgaName, 'Bwari');
  assert.ok(resolveLocation({ stateName: 'Lagos', lgaName: 'Not An LGA' }).error);
});

test('small-cell suppression removes every cell below the threshold', () => {
  const result = sanitizeAggregateCells(
    [
      { label: 'safe', cases: 5 },
      { label: 'small', cases: 4 },
      { label: 'empty', cases: 0 },
    ],
    5,
  );
  assert.equal(result.safeRows.length, 1);
  assert.equal(result.safeRows[0].label, 'safe');
  assert.equal(result.suppressedCells, 1);
});

test('age bands never expose exact age', () => {
  assert.equal(getAgeBand(0), '0-4');
  assert.equal(getAgeBand(9), '5-9');
  assert.equal(getAgeBand(29), '18-29');
  assert.equal(getAgeBand(60), '60+');
  assert.equal(getAgeBand(-1), null);
});

test('facility writes stay in facility DB and aggregate DB publishes only safe counts', () => {
  const harness = createTestContext();
  try {
    for (let index = 1; index <= 4; index += 1) {
      const result = recordEncounter(
        harness.ctx,
        harness.facility.id,
        encounterPayload(index),
      );
      assert.equal(result.ok, true);
    }

    let overview = getAdminOverview(harness.ctx, { months: 12 });
    assert.ok(overview.summary.suppressedCells >= 1);
    assert.equal(overview.summary.totalCases, 0);
    assert.equal(overview.topDiseases.length, 0);
    assert.equal(overview.monthlyTrend.every((item) => item.cases === null), true);

    const fifth = recordEncounter(
      harness.ctx,
      harness.facility.id,
      encounterPayload(5),
    );
    assert.equal(fifth.ok, true);

    overview = getAdminOverview(harness.ctx, { months: 12 });
    assert.equal(overview.summary.totalCases, 5);
    assert.equal(overview.topDiseases[0].code, 'BA00');
    assert.equal(overview.topDiseases[0].cases, 5);

    const facilityOverview = getFacilityOverview(
      harness.ctx,
      harness.facility.id,
    );
    assert.equal(facilityOverview.stats.totalPatients, 5);
    assert.equal(
      facilityOverview.recentEncounters[0].patientName.startsWith('Synthetic Patient'),
      true,
    );

    const patientTables = harness.ctx.facilityDb
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
      .all()
      .map((row) => row.name);
    const aggregateTables = harness.ctx.aggregateDb
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
      .all()
      .map((row) => row.name);
    assert.ok(patientTables.includes('patients'));
    assert.ok(!aggregateTables.includes('patients'));
    assert.ok(!aggregateTables.includes('encounters'));

    const serializedAdmin = JSON.stringify(overview);
    assert.equal(serializedAdmin.includes('Synthetic Patient'), false);
    assert.equal(serializedAdmin.includes('HN-1'), false);

    const exported = getAdminExportRows(harness.ctx, { months: 12 });
    assert.equal(exported.rows.length, 1);
    assert.equal(exported.rows[0].cases, 5);
    assert.equal('facilityId' in exported.rows[0], false);
    assert.equal('patientName' in exported.rows[0], false);
  } finally {
    harness.cleanup();
  }
});

test('offline retries are idempotent and batches validate individual rows', () => {
  const harness = createTestContext();
  try {
    const payload = encounterPayload(10);
    payload.clientSubmissionId = 'submission-stable-id';
    const first = recordEncounter(harness.ctx, harness.facility.id, payload);
    const retry = recordEncounter(harness.ctx, harness.facility.id, payload);
    assert.equal(first.ok, true);
    assert.equal(retry.ok, true);
    assert.equal(retry.duplicate, true);
    assert.equal(
      harness.ctx.aggregateDb
        .prepare('SELECT SUM(case_count) AS count FROM surveillance_aggregates')
        .get().count,
      1,
    );

    const batch = recordBatch(
      harness.ctx,
      harness.facility.id,
      [
        encounterPayload(11),
        {
          ...encounterPayload(12),
          patient: {
            ...encounterPayload(12).patient,
            lgaCode: 'NG-LAG-NOPE',
            lgaName: 'Not An LGA',
          },
        },
      ],
      { source: 'excel', fileLabel: 'Test workbook' },
    );
    assert.equal(batch.accepted, 1);
    assert.equal(batch.rejected, 1);
    assert.equal(batch.rejectedRows[0].rowNumber, 3);

    const rebuilt = rebuildAggregates(harness.ctx);
    assert.equal(rebuilt.ok, true);
    assert.equal(
      harness.ctx.aggregateDb
        .prepare('SELECT SUM(case_count) AS count FROM surveillance_aggregates')
        .get().count,
      2,
    );
  } finally {
    harness.cleanup();
  }
});

test('context questions require consent, protect minors, and suppress sensitive cells at k=10', () => {
  const harness = createTestContext();
  try {
    const addAdult = (index) =>
      recordEncounter(
        harness.ctx,
        harness.facility.id,
        encounterPayload(index, {
          contextConsent: true,
          context: {
            tobacco_use: 'current',
            last_intercourse: 'within_week',
            last_exercise: 'never',
          },
        }),
      );
    const addMinor = (index) =>
      recordEncounter(
        harness.ctx,
        harness.facility.id,
        {
          ...encounterPayload(index),
          patient: {
            ...encounterPayload(index).patient,
            ageYears: 15,
          },
          contextConsent: true,
          context: {
            tobacco_use: 'current',
            last_intercourse: 'within_week',
            last_exercise: 'never',
          },
        },
      );
    const addPneumoniaControl = (index) =>
      recordEncounter(
        harness.ctx,
        harness.facility.id,
        {
          ...encounterPayload(index),
          diagnoses: [{ originalText: 'Pneumonia', icd11Code: 'CA40' }],
          contextConsent: true,
          context: {
            tobacco_use: 'never',
            last_exercise: 'today',
          },
        },
      );
    const addHypertensionNever = (index) =>
      recordEncounter(
        harness.ctx,
        harness.facility.id,
        encounterPayload(index, {
          contextConsent: true,
          context: {
            tobacco_use: 'never',
            last_exercise: 'today',
          },
        }),
      );

    for (let index = 1; index <= 9; index += 1) addAdult(index);
    for (let index = 10; index <= 14; index += 1) addMinor(index);
    for (let index = 15; index <= 24; index += 1) addPneumoniaControl(index);
    for (let index = 25; index <= 34; index += 1) addHypertensionNever(index);
    for (let index = 35; index <= 37; index += 1) {
      const noConsent = recordEncounter(
        harness.ctx,
        harness.facility.id,
        encounterPayload(index, {
          contextConsent: false,
          context: {
            tobacco_use: 'current',
            last_intercourse: 'within_week',
          },
        }),
      );
      assert.equal(noConsent.ok, true);
    }

    const contextRows = harness.ctx.facilityDb
      .prepare('SELECT * FROM encounter_context')
      .all();
    assert.equal(contextRows.length, 34);
    const minorRows = contextRows.filter((row) => row.age_18_plus === 0);
    assert.equal(minorRows.length, 5);
    assert.equal(minorRows.every((row) => row.last_intercourse === null), true);

    const allSexual = harness.ctx.aggregateDb
      .prepare(
        `SELECT SUM(case_count) AS count FROM correlation_aggregates
         WHERE disease_code = 'ALL' AND question_key = 'last_intercourse'`,
      )
      .get().count;
    assert.equal(allSexual, 9);

    let correlations = getAdminContextCorrelations(harness.ctx, { months: 12 });
    assert.equal(correlations.meta.threshold, 10);
    const sexualQuestion = correlations.questions.find(
      (question) => question.key === 'last_intercourse',
    );
    assert.equal(sexualQuestion.answers.length, 0);
    assert.equal(sexualQuestion.suppressedAnswers, 1);

    const columns = harness.ctx.aggregateDb
      .prepare('PRAGMA table_info(correlation_aggregates)')
      .all()
      .map((column) => column.name);
    assert.ok(columns.includes('period_quarter'));
    assert.ok(!columns.includes('facility_id'));
    assert.ok(!columns.includes('state_code'));
    assert.ok(!columns.includes('lga_code'));

    const tenthAdult = addAdult(38);
    assert.equal(tenthAdult.ok, true);
    correlations = getAdminContextCorrelations(harness.ctx, { months: 12 });
    const updatedSexual = correlations.questions.find(
      (question) => question.key === 'last_intercourse',
    );
    const withinWeek = updatedSexual.answers.find(
      (answer) => answer.value === 'within_week',
    );
    assert.equal(withinWeek?.cases, 10);

    const tobaccoSignal = correlations.signals.find(
      (signal) =>
        signal.diseaseCode === 'BA00' &&
        signal.questionKey === 'tobacco_use' &&
        signal.answerKey === 'current',
    );
    assert.ok(tobaccoSignal);
    assert.ok(tobaccoSignal.differencePoints > 0);
    assert.equal(tobaccoSignal.diseaseCases, 15);
  } finally {
    harness.cleanup();
  }
});

test('prescriptions stay facility-scoped and publish only suppressed national signals', () => {
  const harness = createTestContext();
  try {
    const addPrescription = (
      index,
      outcome,
      { ageYears = 45, sex = 'female', medicationCode = 'MED-AML' } = {},
    ) =>
      recordEncounter(
        harness.ctx,
        harness.facility.id,
        encounterPayload(index, {
          patient: {
            ...encounterPayload(index).patient,
            ageYears,
            sex,
          },
          encounter: {
            ...encounterPayload(index).encounter,
            outcome,
          },
          prescriptions: [
            {
              medicationCode,
              diagnosisCode: 'BA00',
              dose: '5 mg',
              frequency: 'Once daily',
              route: 'Oral',
              durationDays: 30,
            },
          ],
        }),
      );

    for (let index = 1; index <= 8; index += 1) {
      assert.equal(addPrescription(index, 'treated').ok, true);
    }
    for (let index = 9; index <= 14; index += 1) {
      assert.equal(addPrescription(index, 'admitted').ok, true);
    }
    for (let index = 15; index <= 18; index += 1) {
      assert.equal(
        addPrescription(index, 'treated', { ageYears: 14 }).ok,
        true,
      );
    }
    for (let index = 19; index <= 20; index += 1) {
      assert.equal(
        recordEncounter(
          harness.ctx,
          harness.facility.id,
          encounterPayload(index, {
            noMedication: true,
            noMedicationReason: 'none_indicated',
          }),
        ).ok,
        true,
      );
    }

    const facilityStatuses = harness.ctx.facilityDb
      .prepare(
        `SELECT status, COUNT(*) AS count
         FROM encounter_prescription_status GROUP BY status`,
      )
      .all();
    assert.deepEqual(
      Object.fromEntries(facilityStatuses.map((row) => [row.status, row.count])),
      { prescribed: 18, none: 2 },
    );
    assert.equal(
      harness.ctx.facilityDb
        .prepare('SELECT COUNT(*) AS count FROM prescriptions')
        .get().count,
      18,
    );

    const history = getFacilityPrescriptionHistory(
      harness.ctx,
      harness.facility.id,
      { search: 'Amlodipine' },
    );
    assert.equal(history.summary.totalPrescriptionItems, 18);
    assert.equal(history.summary.documentationRate, 100);
    assert.equal(history.total, 18);
    assert.equal(history.history[0].medicationCode, 'MED-AML');

    const aggregateColumns = harness.ctx.aggregateDb
      .prepare('PRAGMA table_info(prescription_aggregates)')
      .all()
      .map((column) => column.name);
    assert.ok(aggregateColumns.includes('medication_code'));
    assert.equal(aggregateColumns.includes('facility_id'), false);
    assert.equal(aggregateColumns.includes('state_code'), false);
    assert.equal(aggregateColumns.includes('lga_code'), false);

    const intelligence = getAdminPrescriptionIntelligence(harness.ctx, {
      months: 12,
      diseaseCode: 'BA00',
      medicationCode: 'MED-AML',
    });
    const combination = intelligence.combinations.find(
      (item) =>
        item.diseaseCode === 'BA00' && item.medicationCode === 'MED-AML',
    );
    assert.equal(combination?.routineCases, 12);
    assert.equal(combination?.escalatedCases, 6);
    assert.equal(combination?.totalCases, 18);
    assert.equal(intelligence.selected?.medicationCode, 'MED-AML');
    assert.ok(
      intelligence.selected?.demography.some(
        (row) =>
          row.ageBand === '45-59' &&
          row.sex === 'female' &&
          row.routineCases === 8 &&
          row.escalatedCases === 6,
      ),
    );
    assert.equal(intelligence.selected?.suppressedDemographyCells, 1);

    const serialized = JSON.stringify(intelligence);
    assert.equal(serialized.includes('Synthetic Patient'), false);
    assert.equal(serialized.includes('HN-'), false);
  } finally {
    harness.cleanup();
  }
});
