import { lastNMonths } from './privacy.mjs';
import { registerFacility, recordEncounter } from './db.mjs';
import { listIcd11 } from './icd11.mjs';
import { getLocationStates } from './locations.mjs';
import { listMedications } from './medications.mjs';

const facilitiesSeed = [
  {
    id: 'fac_luth',
    code: 'LUTH-LAG',
    name: 'Lagos University Teaching Hospital',
    facilityType: 'Tertiary hospital',
    ownership: 'Federal',
    stateName: 'Lagos',
    lgaName: 'Mushin',
    weight: 1.45,
  },
  {
    id: 'fac_uch',
    code: 'UCH-OYO',
    name: 'University College Hospital, Ibadan',
    facilityType: 'Tertiary hospital',
    ownership: 'Federal',
    stateName: 'Oyo',
    lgaName: 'Ibadan North',
    weight: 1.15,
  },
  {
    id: 'fac_abuth',
    code: 'ABUTH-KAD',
    name: 'Ahmadu Bello University Teaching Hospital',
    facilityType: 'Tertiary hospital',
    ownership: 'Federal',
    stateName: 'Kaduna',
    lgaName: 'Zaria',
    weight: 0.75,
  },
  {
    id: 'fac_unth',
    code: 'UNTH-ENU',
    name: 'University of Nigeria Teaching Hospital',
    facilityType: 'Tertiary hospital',
    ownership: 'Federal',
    stateName: 'Enugu',
    lgaName: 'Enugu North',
    weight: 0.9,
  },
  {
    id: 'fac_akth',
    code: 'AKTH-KAN',
    name: 'Aminu Kano Teaching Hospital',
    facilityType: 'Tertiary hospital',
    ownership: 'Federal',
    stateName: 'Kano',
    lgaName: 'Tarauni',
    weight: 0.95,
  },
  {
    id: 'fac_fmc_owerri',
    code: 'FMC-IMO',
    name: 'Federal Medical Centre, Owerri',
    facilityType: 'Secondary hospital',
    ownership: 'Federal',
    stateName: 'Imo',
    lgaName: 'Owerri Municipal',
    weight: 0.7,
  },
  {
    id: 'fac_upth',
    code: 'UPTH-RIV',
    name: 'University of Port Harcourt Teaching Hospital',
    facilityType: 'Tertiary hospital',
    ownership: 'Federal',
    stateName: 'Rivers',
    lgaName: 'Obio/Akpor',
    weight: 0.85,
  },
  {
    id: 'fac_wuse',
    code: 'WDH-FCT',
    name: 'Wuse District Hospital',
    facilityType: 'Secondary hospital',
    ownership: 'FCT Health Authority',
    stateName: 'FCT',
    lgaName: 'Municipal Area Council',
    weight: 0.65,
  },
  {
    id: 'fac_fmc_yola',
    code: 'FMC-ADA',
    name: 'Federal Medical Centre, Yola',
    facilityType: 'Secondary hospital',
    ownership: 'Federal',
    stateName: 'Adamawa',
    lgaName: 'Yola North',
    weight: 0.5,
  },
];

const diseaseWeights = [
  { code: '1F40', weight: 24, age: [1, 72] },
  { code: 'BA00', weight: 15, age: [32, 86] },
  { code: '1A07', weight: 7.5, age: [5, 58] },
  { code: '5A11', weight: 7.2, age: [28, 86] },
  { code: 'CA23', weight: 5.4, age: [4, 68] },
  { code: 'CA40', weight: 5.2, age: [1, 82] },
  { code: '1B10', weight: 4.5, age: [14, 74] },
  { code: '3A51', weight: 3.6, age: [1, 38] },
  { code: 'BD10', weight: 3.4, age: [42, 86] },
  { code: '6A70', weight: 3.5, age: [14, 76] },
  { code: 'GB61', weight: 2.9, age: [34, 86] },
  { code: '8B20', weight: 2.6, age: [44, 88] },
  { code: 'RA01.0', weight: 2.2, age: [10, 86] },
  { code: '1F03', weight: 2.5, age: [0, 16] },
  { code: '1A00', weight: 1.5, age: [4, 68] },
  { code: '1A02', weight: 1.6, age: [0, 55] },
  { code: '1C62', weight: 2.3, age: [15, 58] },
  { code: '1D61.2', weight: 0.9, age: [8, 66] },
  { code: '6B00', weight: 2.2, age: [14, 68] },
  { code: '1D20', weight: 1.2, age: [8, 64] },
  { code: '5A10', weight: 0.8, age: [2, 36] },
  { code: 'BA01', weight: 2, age: [44, 86] },
];

const maleFirstNames = [
  'Adebayo', 'Chinedu', 'Aminu', 'Emeka', 'Tunde', 'Ibrahim', 'Ifeanyi',
  'Musa', 'Seyi', 'Chukwuma', 'Yusuf', 'Obinna', 'Kelechi', 'Damilola',
  'Bello', 'Uche', 'Samuel', 'Abdul', 'Femi', 'Nnamdi',
];

const femaleFirstNames = [
  'Adaeze', 'Aisha', 'Ngozi', 'Funmilayo', 'Zainab', 'Chiamaka', 'Yetunde',
  'Halima', 'Ifeoma', 'Bukola', 'Amarachi', 'Fatima', 'Titilayo', 'Nneka',
  'Rukayat', 'Blessing', 'Kemi', 'Hauwa', 'Oluwakemi', 'Chinwe',
];

const surnames = [
  'Okafor', 'Adeyemi', 'Musa', 'Eze', 'Bello', 'Ibrahim', 'Balogun',
  'Nwosu', 'Danjuma', 'Ojo', 'Umeh', 'Lawal', 'Okoro', 'Ogunleye',
  'Abubakar', 'Chukwu', 'Adebisi', 'Suleiman', 'Onuoha', 'Olatunji',
];

const sources = [
  { value: 'manual', weight: 55 },
  { value: 'excel', weight: 28 },
  { value: 'ocr_scan', weight: 13 },
  { value: 'offline_sync', weight: 4 },
];

const outcomes = [
  { value: 'treated', weight: 82 },
  { value: 'admitted', weight: 12 },
  { value: 'referred', weight: 5 },
  { value: 'died', weight: 1 },
];

const medicationEntries = listMedications();

function mulberry32(seed) {
  let value = seed >>> 0;
  return function random() {
    value += 0x6d2b79f5;
    let result = value;
    result = Math.imul(result ^ (result >>> 15), result | 1);
    result ^= result + Math.imul(result ^ (result >>> 7), result | 61);
    return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
  };
}

function weightedPick(random, entries, getWeight = (entry) => entry.weight) {
  const total = entries.reduce((sum, entry) => sum + getWeight(entry), 0);
  let cursor = random() * total;
  for (const entry of entries) {
    cursor -= getWeight(entry);
    if (cursor <= 0) return entry;
  }
  return entries[entries.length - 1];
}

function randomInt(random, min, max) {
  return Math.floor(random() * (max - min + 1)) + min;
}

function seasonMultiplier(code, monthNumber) {
  const rainy = [6, 7, 8, 9].includes(monthNumber);
  const dry = [11, 12, 1, 2, 3].includes(monthNumber);
  if (code === '1F40') return rainy ? 1.38 : dry ? 0.76 : 1;
  if (code === '1A00') return rainy ? 1.5 : 0.82;
  if (code === '1A07') return rainy ? 1.12 : 0.94;
  if (code === '1D61.2') return dry ? 1.65 : 0.62;
  if (code === '1F03') return dry ? 1.35 : 0.85;
  if (code === 'CA40') return dry ? 1.18 : 0.92;
  if (code === 'CA23') return dry ? 1.12 : 0.95;
  return 1;
}

function syntheticName(random, sex) {
  const first = sex === 'female'
    ? femaleFirstNames[randomInt(random, 0, femaleFirstNames.length - 1)]
    : maleFirstNames[randomInt(random, 0, maleFirstNames.length - 1)];
  const surname = surnames[randomInt(random, 0, surnames.length - 1)];
  return `${first} ${surname}`;
}

function isoDateInMonth(random, month, today) {
  const [year, monthNumber] = month.split('-').map(Number);
  const lastDay = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const cap =
    month === today.slice(0, 7)
      ? Math.min(lastDay, Number(today.slice(8, 10)))
      : lastDay;
  const day = randomInt(random, 1, Math.max(cap, 1));
  return `${month}-${String(day).padStart(2, '0')}`;
}

function getLocation(state, lgaName) {
  const lga = state.lgas.find((item) => item.name === lgaName);
  if (!lga) {
    throw new Error(`Seed location not found: ${state.name} / ${lgaName}`);
  }
  return lga;
}

function syntheticContext(random, primaryDiseaseCode, ageYears) {
  if (random() > 0.78) {
    return { contextConsent: false };
  }

  const adult = ageYears >= 18;
  const cardiometabolic = ['BA00', 'BA01', '5A11', 'BD10', 'GB61'].includes(
    primaryDiseaseCode,
  );
  const respiratoryRisk = ['1B10', 'CA40'].includes(primaryDiseaseCode);
  const mentalHealth = ['6A70', '6B00'].includes(primaryDiseaseCode);
  const hiv = primaryDiseaseCode === '1C62';

  const tobacco = adult
    ? weightedPick(
        random,
        cardiometabolic || respiratoryRisk
          ? [
              { value: 'never', weight: 49 },
              { value: 'former', weight: 19 },
              { value: 'current', weight: 32 },
            ]
          : [
              { value: 'never', weight: 72 },
              { value: 'former', weight: 14 },
              { value: 'current', weight: 14 },
            ],
      ).value
    : 'never';

  const alcohol = adult
    ? weightedPick(
        random,
        cardiometabolic
          ? [
              { value: 'never', weight: 32 },
              { value: 'occasional', weight: 24 },
              { value: 'weekly', weight: 30 },
              { value: 'daily', weight: 14 },
            ]
          : [
              { value: 'never', weight: 45 },
              { value: 'occasional', weight: 31 },
              { value: 'weekly', weight: 19 },
              { value: 'daily', weight: 5 },
            ],
      ).value
    : 'never';

  const exercise = weightedPick(
    random,
    cardiometabolic
      ? [
          { value: 'today', weight: 7 },
          { value: '2_3_days', weight: 9 },
          { value: 'within_week', weight: 12 },
          { value: '2_4_weeks', weight: 18 },
          { value: 'over_month', weight: 25 },
          { value: 'never', weight: 29 },
        ]
      : mentalHealth
        ? [
            { value: 'today', weight: 9 },
            { value: '2_3_days', weight: 11 },
            { value: 'within_week', weight: 14 },
            { value: '2_4_weeks', weight: 18 },
            { value: 'over_month', weight: 25 },
            { value: 'never', weight: 23 },
          ]
        : [
            { value: 'today', weight: 18 },
            { value: '2_3_days', weight: 17 },
            { value: 'within_week', weight: 18 },
            { value: '2_4_weeks', weight: 14 },
            { value: 'over_month', weight: 19 },
            { value: 'never', weight: 14 },
          ],
  ).value;

  const sleep = weightedPick(
    random,
    mentalHealth
      ? [
          { value: 'under_5', weight: 34 },
          { value: '5_6', weight: 36 },
          { value: '7_8', weight: 23 },
          { value: '9_plus', weight: 7 },
        ]
      : [
          { value: 'under_5', weight: 12 },
          { value: '5_6', weight: 25 },
          { value: '7_8', weight: 48 },
          { value: '9_plus', weight: 15 },
        ],
  ).value;

  const context = {
    tobacco_use: tobacco,
    alcohol_use: alcohol,
    last_exercise: exercise,
    sleep_hours: sleep,
  };

  if (adult) {
    context.last_intercourse = weightedPick(
      random,
      hiv
        ? [
            { value: 'within_week', weight: 39 },
            { value: 'within_month', weight: 24 },
            { value: 'one_to_six_months', weight: 13 },
            { value: 'over_six_months', weight: 8 },
            { value: 'never', weight: 4 },
            { value: 'prefer_not_to_say', weight: 12 },
          ]
        : [
            { value: 'within_week', weight: 27 },
            { value: 'within_month', weight: 21 },
            { value: 'one_to_six_months', weight: 15 },
            { value: 'over_six_months', weight: 12 },
            { value: 'never', weight: 8 },
            { value: 'prefer_not_to_say', weight: 17 },
          ],
    ).value;
    context.recent_new_partner = weightedPick(
      random,
      hiv
        ? [
            { value: 'yes', weight: 43 },
            { value: 'no', weight: 43 },
            { value: 'prefer_not_to_say', weight: 14 },
          ]
        : [
            { value: 'yes', weight: 17 },
            { value: 'no', weight: 63 },
            { value: 'prefer_not_to_say', weight: 20 },
          ],
    ).value;
  }

  return { contextConsent: true, context };
}

function syntheticPrescription(random, primaryDiseaseCode, outcome) {
  const noMedicationChance = outcome === 'treated' ? 0.065 : 0.025;
  if (random() < noMedicationChance) {
    return {
      prescriptions: [],
      noMedication: true,
      noMedicationReason: weightedPick(random, [
        { value: 'out_of_stock', weight: 30 },
        { value: 'diagnostic_only', weight: 24 },
        { value: 'none_indicated', weight: 22 },
        { value: 'declined', weight: 14 },
        { value: 'referral_only', weight: 10 },
      ]).value,
    };
  }

  const matching = medicationEntries.filter((entry) =>
    entry.commonFor.includes(primaryDiseaseCode),
  );
  const pool = matching.length
    ? matching
    : medicationEntries.filter((entry) => entry.code === 'MED-PAR');
  const oral = pool.filter((entry) => entry.route === 'Oral');
  const nonOral = pool.filter((entry) => entry.route !== 'Oral');
  const rank = new Map(pool.map((entry, index) => [entry.code, index]));

  let primary;
  if (outcome === 'treated') {
    const routinePool = oral.length ? oral : pool;
    primary = weightedPick(
      random,
      routinePool,
      (entry) => 1 / ((rank.get(entry.code) ?? 0) + 1),
    );
  } else {
    const escalationPool = [...nonOral, ...oral];
    primary = weightedPick(
      random,
      escalationPool.length ? escalationPool : pool,
      (entry) =>
        entry.route === 'Oral'
          ? 0.55 / ((rank.get(entry.code) ?? 0) + 1)
          : 3.2,
    );
  }

  const prescriptions = [
    { medicationCode: primary.code, diagnosisCode: primaryDiseaseCode },
  ];
  const secondaryPool = oral.filter((entry) => entry.code !== primary.code);
  if (secondaryPool.length && random() < 0.3) {
    const secondary = weightedPick(
      random,
      secondaryPool,
      (entry) => 1 / ((rank.get(entry.code) ?? 1) + 1),
    );
    prescriptions.push({
      medicationCode: secondary.code,
      diagnosisCode: primaryDiseaseCode,
    });
  }

  return {
    prescriptions,
    noMedication: false,
    noMedicationReason: null,
  };
}

export function seedDatabase(ctx) {
  const existing = ctx.facilityDb
    .prepare('SELECT COUNT(*) AS count FROM facilities')
    .get().count;
  if (existing > 0) {
    return { seeded: false, facilities: existing };
  }

  const states = getLocationStates();
  const catalog = new Map(listIcd11().map((entry) => [entry.code, entry]));

  const facilities = facilitiesSeed.map((facility, index) => {
    const state = states.find((item) => item.name === facility.stateName);
    if (!state) throw new Error(`Seed state not found: ${facility.stateName}`);
    const lga = getLocation(state, facility.lgaName);
    return {
      ...facility,
      stateCode: state.id,
      lgaCode: lga.id,
      state,
      lga,
      seed: 20261218 + index * 97,
    };
  });

  for (const facility of facilities) {
    registerFacility(ctx, facility);
  }

  const today = new Date().toISOString().slice(0, 10);
  const months = lastNMonths(12);
  let encounterCount = 0;
  const facilityTotals = new Map();

  ctx.facilityDb.exec('BEGIN IMMEDIATE');
  ctx.aggregateDb.exec('BEGIN IMMEDIATE');
  try {
    for (const facility of facilities) {
      const random = mulberry32(facility.seed);
      const patientPool = [];
      let sequence = 1;
      let facilityCount = 0;

      for (const month of months) {
        const monthNumber = Number(month.slice(5));
        const monthlyEncounters = Math.max(
          20,
          Math.round(84 * facility.weight * (0.9 + random() * 0.2)),
        );

        for (let index = 0; index < monthlyEncounters; index += 1) {
          const reusePatient =
            patientPool.length > 6 && random() < 0.32
              ? patientPool[randomInt(random, 0, patientPool.length - 1)]
              : null;

          let patient;
          let age;
          let sex;
          if (reusePatient) {
            patient = reusePatient;
            age = patient.ageYears;
            sex = patient.sex;
          } else {
            const primaryDisease = weightedPick(random, diseaseWeights, (entry) => {
              return entry.weight * seasonMultiplier(entry.code, monthNumber);
            });
            age = randomInt(random, primaryDisease.age[0], primaryDisease.age[1]);
            sex = random() < 0.525 ? 'female' : 'male';
            const hospitalNumber = `${facility.code}-${yearOfMonth(month)}-${String(sequence).padStart(5, '0')}`;
            sequence += 1;
            const locationState =
              random() < 0.7 || facility.state.lgas.length < 2
                ? facility.lga
                : facility.state.lgas[
                    randomInt(random, 0, facility.state.lgas.length - 1)
                  ];
            patient = {
              hospitalNumber,
              fullName: syntheticName(random, sex),
              ageYears: age,
              sex,
              dateOfBirth: `${Math.max(1940, 2026 - age)}-${String(
                randomInt(random, 1, 12),
              ).padStart(2, '0')}-${String(randomInt(random, 1, 28)).padStart(2, '0')}`,
              stateCode: facility.stateCode,
              stateName: facility.stateName,
              lgaCode: locationState.id,
              lgaName: locationState.name,
              ward: `Ward ${randomInt(random, 1, 6)}`,
            };
            patientPool.push(patient);
          }

          const eligibleDiseases = diseaseWeights.filter(
            (entry) => age >= entry.age[0] && age <= entry.age[1],
          );
          const primaryDisease = weightedPick(
            random,
            eligibleDiseases.length ? eligibleDiseases : diseaseWeights,
            (entry) => entry.weight * seasonMultiplier(entry.code, monthNumber),
          );
          const diagnosisCodes = [primaryDisease.code];
          if (
            primaryDisease.code !== 'BA00' &&
            age >= 38 &&
            random() < 0.11
          ) {
            diagnosisCodes.push('BA00');
          }
          if (
            primaryDisease.code !== '5A11' &&
            age >= 34 &&
            random() < 0.065
          ) {
            diagnosisCodes.push('5A11');
          }

          const diagnoses = diagnosisCodes.map((code) => {
            const entry = catalog.get(code);
            return {
              originalText: entry?.shortTitle ?? code,
              icd11Code: code,
            };
          });

          const encounterDate = isoDateInMonth(random, month, today);
          const source = weightedPick(random, sources).value;
          const outcome = weightedPick(random, outcomes).value;
          const context = syntheticContext(random, primaryDisease.code, age);
          const prescription = syntheticPrescription(
            random,
            primaryDisease.code,
            outcome,
          );

          const result = recordEncounter(
            ctx,
            facility.id,
            {
              patient,
              encounter: {
                encounterDate,
                outcome,
                source: source === 'offline_sync' ? 'manual' : source,
              },
              diagnoses,
              ...prescription,
              ...context,
            },
            { transactionOpen: true },
          );
          if (!result.ok) {
            throw new Error(`Seed encounter failed: ${result.error}`);
          }
          facilityCount += 1;
          encounterCount += 1;
        }
      }
      facilityTotals.set(facility.id, facilityCount);
    }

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

  const timestamp = new Date().toISOString();
  for (const facility of facilities) {
    const count = facilityTotals.get(facility.id) ?? 0;
    const accepted = Math.max(8, Math.round(count * 0.12));
    ctx.facilityDb
      .prepare(
        `INSERT INTO import_jobs (
          id, facility_id, source, file_label, total_rows, accepted_rows,
          rejected_rows, mapped_rows, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        `imp_seed_${facility.id}`,
        facility.id,
        'excel',
        'Monthly surveillance workbook',
        accepted + 2,
        accepted,
        2,
        accepted,
        timestamp,
      );
    ctx.facilityDb
      .prepare(
        `INSERT INTO sync_batches (
          id, facility_id, source, record_count, accepted_count,
          rejected_count, status, received_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        `sync_seed_${facility.id}`,
        facility.id,
        'excel',
        accepted + 2,
        accepted,
        2,
        'partial',
        timestamp,
      );
  }

  return {
    seeded: true,
    facilities: facilities.length,
    encounters: encounterCount,
  };
}

function yearOfMonth(month) {
  return month.slice(2, 4);
}
