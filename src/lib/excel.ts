import type { Facility, Icd11Entry, ImportRow, MetaResponse } from '../types';
import { createImportRow, type RawImportRow } from './importRows';
import { NIGERIA_STATES } from './locations';
import { MEDICATIONS } from './medications';

type XlsxModule = typeof import('xlsx');
let xlsxPromise: Promise<XlsxModule> | null = null;

async function loadXlsx(): Promise<XlsxModule> {
  if (!xlsxPromise) {
    xlsxPromise = import('xlsx')
      .then((runtime) => (runtime.default ?? runtime) as XlsxModule)
      .catch((error) => {
        xlsxPromise = null;
        throw error;
      });
  }
  return xlsxPromise;
}

export interface ExcelField {
  key: keyof RawImportRow | 'facilityCode';
  header: string;
  required: boolean;
  description: string;
  example: string;
}

export const EXCEL_FIELDS: ExcelField[] = [
  {
    key: 'facilityCode',
    header: 'facility_code',
    required: false,
    description: 'Your facility code. If supplied, it must match the active facility.',
    example: 'LUTH-LAG',
  },
  {
    key: 'hospitalNumber',
    header: 'hospital_number',
    required: true,
    description: 'Unique patient identifier within the facility.',
    example: 'LUTH-LAG-26-00001',
  },
  {
    key: 'patientName',
    header: 'patient_name',
    required: true,
    description: 'Patient full name. Kept only in the facility database.',
    example: 'SAMPLE Adaeze Okafor',
  },
  {
    key: 'sex',
    header: 'sex',
    required: true,
    description: 'Female, male, other or unknown.',
    example: 'Female',
  },
  {
    key: 'dateOfBirth',
    header: 'date_of_birth',
    required: false,
    description: 'Date of birth in DD/MM/YYYY or YYYY-MM-DD. Age is derived if missing.',
    example: '14/06/1990',
  },
  {
    key: 'ageYears',
    header: 'age_years',
    required: false,
    description: 'Age in completed years. Required when date of birth is unavailable.',
    example: '35',
  },
  {
    key: 'stateName',
    header: 'state',
    required: true,
    description: 'Nigerian state or FCT.',
    example: 'Lagos',
  },
  {
    key: 'lgaName',
    header: 'lga',
    required: true,
    description: 'Local Government Area within the selected state.',
    example: 'Mushin',
  },
  {
    key: 'ward',
    header: 'ward',
    required: false,
    description: 'Ward or community of residence (optional).',
    example: 'Ward 4',
  },
  {
    key: 'phone',
    header: 'phone',
    required: false,
    description: 'Patient contact number (optional, facility-only).',
    example: '08030000000',
  },
  {
    key: 'encounterDate',
    header: 'encounter_date',
    required: true,
    description: 'Date the patient was seen.',
    example: '12/12/2026',
  },
  {
    key: 'diseaseText',
    header: 'disease_text',
    required: true,
    description: 'Diagnosis in any wording or language variant used by the clinic.',
    example: 'High BP',
  },
  {
    key: 'icd11Code',
    header: 'icd11_code',
    required: false,
    description: 'Optional ICD-11 code. If blank, disease_text is normalised automatically.',
    example: 'BA00',
  },
  {
    key: 'outcome',
    header: 'outcome',
    required: false,
    description: 'treated, admitted, referred or died.',
    example: 'treated',
  },
  {
    key: 'medicationText',
    header: 'medication_text',
    required: false,
    description:
      'One or more prescribed medicines from the Toplam catalogue, separated by semicolons. Leave blank when no medicine was issued.',
    example: 'Amlodipine',
  },
  {
    key: 'medicationDose',
    header: 'medication_dose',
    required: false,
    description: 'Dose or strength as written on the prescription.',
    example: '5 mg',
  },
  {
    key: 'medicationFrequency',
    header: 'medication_frequency',
    required: false,
    description: 'How often the medicine is taken.',
    example: 'Once daily',
  },
  {
    key: 'medicationDurationDays',
    header: 'medication_duration_days',
    required: false,
    description: 'Planned duration in days.',
    example: '30',
  },
  {
    key: 'noMedication',
    header: 'no_medication',
    required: false,
    description:
      'Set to yes when the consultation intentionally resulted in no medicine. This distinguishes a documented no-prescription decision from a missing field.',
    example: 'no',
  },
  {
    key: 'noMedicationReason',
    header: 'no_medication_reason',
    required: false,
    description:
      'Optional reason when no_medication is yes: none_indicated, diagnostic_only, referral_only, out_of_stock, declined or other.',
    example: '',
  },
  {
    key: 'consent_for_context',
    header: 'consent_for_context',
    required: false,
    description:
      'yes only when the patient consents to de-identified national context aggregation. Required for the context columns to be used.',
    example: 'yes',
  },
  {
    key: 'tobacco_use',
    header: 'tobacco_use',
    required: false,
    description: 'never, former, current or prefer_not_to_say (optional).',
    example: 'never',
  },
  {
    key: 'alcohol_use',
    header: 'alcohol_use',
    required: false,
    description: 'never, occasional, weekly, daily or prefer_not_to_say (optional).',
    example: 'occasional',
  },
  {
    key: 'last_exercise',
    header: 'last_exercise',
    required: false,
    description:
      'today, 2_3_days, within_week, 2_4_weeks, over_month, never or prefer_not_to_say (optional).',
    example: 'within_week',
  },
  {
    key: 'sleep_hours',
    header: 'sleep_hours',
    required: false,
    description: 'under_5, 5_6, 7_8, 9_plus or prefer_not_to_say (optional).',
    example: '7_8',
  },
  {
    key: 'last_intercourse',
    header: 'last_intercourse',
    required: false,
    description:
      'Adult-only (18+), consent-based: within_week, within_month, one_to_six_months, over_six_months, never or prefer_not_to_say.',
    example: 'prefer_not_to_say',
  },
  {
    key: 'recent_new_partner',
    header: 'recent_new_partner',
    required: false,
    description:
      'Adult-only (18+), consent-based: yes, no or prefer_not_to_say.',
    example: 'prefer_not_to_say',
  },
];

export const HEADER_ALIASES: Record<string, string[]> = {
  facilityCode: ['facility code', 'facility', 'hospital code'],
  hospitalNumber: [
    'hospital number',
    'hospital no',
    'hosp no',
    'patient id',
    'file number',
    'hospital_number',
    'hn',
  ],
  patientName: ['patient name', 'full name', 'name', 'patient', 'patient_name'],
  sex: ['sex', 'gender'],
  dateOfBirth: ['date of birth', 'dob', 'birth date', 'date_of_birth'],
  ageYears: ['age', 'age years', 'age_years', 'years'],
  stateName: ['state', 'state of residence', 'state name'],
  lgaName: ['lga', 'local government', 'local govt', 'local government area', 'lga name'],
  ward: ['ward', 'community'],
  phone: ['phone', 'phone number', 'telephone', 'mobile', 'contact number'],
  encounterDate: [
    'encounter date',
    'visit date',
    'date seen',
    'date',
    'encounter_date',
  ],
  diseaseText: [
    'disease text',
    'disease',
    'diagnosis',
    'condition',
    'presenting diagnosis',
    'disease_text',
  ],
  icd11Code: ['icd11 code', 'icd 11 code', 'icd11', 'icd code', 'icd11_code'],
  outcome: ['outcome', 'disposition', 'status'],
  medicationText: [
    'medication text',
    'medication',
    'medicine',
    'medicines',
    'drug',
    'drugs',
    'prescription',
    'prescribed medication',
    'treatment',
    'medication_text',
  ],
  medicationDose: [
    'medication dose',
    'dose',
    'dosage',
    'medication strength',
    'medication_dose',
  ],
  medicationFrequency: [
    'medication frequency',
    'frequency',
    'how often',
    'medication_frequency',
  ],
  medicationDurationDays: [
    'medication duration days',
    'duration days',
    'duration',
    'medication_duration_days',
  ],
  noMedication: [
    'no medication',
    'no medicines',
    'no drug prescribed',
    'no_medication',
  ],
  noMedicationReason: [
    'no medication reason',
    'reason no medication',
    'no_medication_reason',
  ],
  consent_for_context: [
    'consent for context',
    'context consent',
    'consent_for_context',
    'consent for aggregate',
  ],
  tobacco_use: ['tobacco use', 'tobacco', 'smoking', 'tobacco_use'],
  alcohol_use: ['alcohol use', 'alcohol', 'drinking', 'alcohol_use'],
  last_exercise: [
    'last exercise',
    'last sport',
    'last time sport',
    'exercise',
    'last_exercise',
  ],
  sleep_hours: ['sleep hours', 'sleep', 'sleep_hours'],
  last_intercourse: [
    'last intercourse',
    'last time intercourse',
    'sexual intercourse',
    'last_intercourse',
  ],
  recent_new_partner: [
    'new partner',
    'recent new partner',
    'new sexual partner',
    'recent_new_partner',
  ],
};

export function normalizeHeader(value: unknown): string {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

function levenshtein(a: string, b: string): number {
  const left = [...a];
  const right = [...b];
  if (!left.length) return right.length;
  if (!right.length) return left.length;
  const previous = Array.from({ length: right.length + 1 }, (_, i) => i);
  for (let i = 1; i <= left.length; i += 1) {
    let diagonal = previous[0];
    previous[0] = i;
    for (let j = 1; j <= right.length; j += 1) {
      const saved = previous[j];
      previous[j] = Math.min(
        previous[j] + 1,
        previous[j - 1] + 1,
        diagonal + (left[i - 1] === right[j - 1] ? 0 : 1),
      );
      diagonal = saved;
    }
  }
  return previous[right.length];
}

export function matchHeader(value: unknown): string | null {
  const header = normalizeHeader(value);
  if (!header) return null;
  for (const [key, aliases] of Object.entries(HEADER_ALIASES)) {
    if (aliases.some((alias) => normalizeHeader(alias) === header)) return key;
  }
  let bestKey: string | null = null;
  let bestScore = 0;
  for (const [key, aliases] of Object.entries(HEADER_ALIASES)) {
    for (const alias of aliases) {
      const candidate = normalizeHeader(alias);
      const score =
        1 - levenshtein(header, candidate) / Math.max(header.length, candidate.length);
      if (score > bestScore) {
        bestScore = score;
        bestKey = key;
      }
    }
  }
  return bestScore >= 0.82 ? bestKey : null;
}

export interface TabularParseResult {
  rows: ImportRow[];
  sheetName: string;
  headerRowNumber: number;
  headers: string[];
  skippedRows: number;
  fileType: 'excel' | 'csv';
}

export async function parseTabularFile(
  file: File,
  facility: Facility,
): Promise<TabularParseResult> {
  const XLSX = await loadXlsx();
  const buffer = await file.arrayBuffer();
  let workbook: ReturnType<XlsxModule['read']>;
  try {
    workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
  } catch {
    throw new Error(
      'This file could not be read as Excel or CSV. If it is a picture or scanned sheet, upload the image to the OCR tab.',
    );
  }
  if (!workbook.SheetNames.length) {
    throw new Error('The workbook does not contain any sheets.');
  }
  const preferred =
    workbook.SheetNames.find(
      (name) => name.toLowerCase() === 'patientencounters',
    ) ??
    workbook.SheetNames.find((name) =>
      /patient|encounter|data|sheet1/i.test(name),
    ) ??
    workbook.SheetNames[0];
  const sheet = workbook.Sheets[preferred];
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: '',
    raw: true,
    blankrows: false,
  });

  let headerIndex = -1;
  let bestMatches = 0;
  let headerMap = new Map<number, string>();
  for (let index = 0; index < Math.min(matrix.length, 12); index += 1) {
    const candidate = new Map<number, string>();
    matrix[index].forEach((cell, columnIndex) => {
      const matched = matchHeader(cell);
      if (matched && ![...candidate.values()].includes(matched)) {
        candidate.set(columnIndex, matched);
      }
    });
    if (candidate.size > bestMatches) {
      bestMatches = candidate.size;
      headerIndex = index;
      headerMap = candidate;
    }
  }

  if (headerIndex < 0 || bestMatches < 4) {
    throw new Error(
      'Could not find a recognised header row. Download the Toplam schema, keep the headers in row 1, and try again.',
    );
  }

  const headers = matrix[headerIndex].map((cell) => String(cell ?? '').trim());
  const rows: ImportRow[] = [];
  let skippedRows = 0;

  for (let index = headerIndex + 1; index < matrix.length; index += 1) {
    const values = matrix[index];
    if (!values || values.every((cell) => String(cell ?? '').trim() === '')) {
      skippedRows += 1;
      continue;
    }
    const raw: RawImportRow = { rowNumber: index + 1 };
    for (const [columnIndex, key] of headerMap.entries()) {
      (raw as unknown as Record<string, unknown>)[key] = values[columnIndex];
    }
    rows.push(createImportRow(raw, facility, file.name.toLowerCase().endsWith('.csv') ? 'csv' : 'excel'));
  }

  return {
    rows,
    sheetName: preferred,
    headerRowNumber: headerIndex + 1,
    headers,
    skippedRows,
    fileType: file.name.toLowerCase().endsWith('.csv') ? 'csv' : 'excel',
  };
}

function getSampleLocation(facility: Facility) {
  const state =
    NIGERIA_STATES.find((item) => item.id === facility.stateCode) ??
    NIGERIA_STATES.find((item) => item.name === 'Lagos') ??
    NIGERIA_STATES[0];
  return {
    stateName: state.name,
    lgaName:
      state.lgas.find((lga) => lga.id === facility.lgaCode)?.name ??
      state.lgas[0]?.name ??
      '',
  };
}

export async function downloadExcelTemplate(
  facility: Facility,
  meta: Pick<MetaResponse, 'icd11'> & { icd11?: Icd11Entry[] },
): Promise<void> {
  const XLSX = await loadXlsx();
  const location = getSampleLocation(facility);
  const headers = EXCEL_FIELDS.map((field) => field.header);
  const examples: Array<Record<string, unknown>> = [
    {
      facilityCode: facility.code,
      hospitalNumber: `${facility.code}-26-10001`,
      patientName: 'SAMPLE Adaeze Okafor',
      sex: 'Female',
      dateOfBirth: '14/06/1990',
      ageYears: 35,
      stateName: location.stateName,
      lgaName: location.lgaName,
      ward: 'Ward 4',
      phone: '08030000001',
      encounterDate: '12/12/2026',
      diseaseText: 'High BP',
      icd11Code: '',
      outcome: 'treated',
      medicationText: 'Amlodipine',
      medicationDose: '5 mg',
      medicationFrequency: 'Once daily',
      medicationDurationDays: 30,
      noMedication: 'no',
      noMedicationReason: '',
      consent_for_context: 'yes',
      tobacco_use: 'never',
      alcohol_use: 'occasional',
      last_exercise: 'within_week',
      sleep_hours: '7_8',
      last_intercourse: 'prefer_not_to_say',
      recent_new_partner: 'prefer_not_to_say',
    },
    {
      facilityCode: facility.code,
      hospitalNumber: `${facility.code}-26-10002`,
      patientName: 'SAMPLE Musa Ibrahim',
      sex: 'Male',
      dateOfBirth: '03/02/2014',
      ageYears: 12,
      stateName: location.stateName,
      lgaName: location.lgaName,
      ward: 'Ward 2',
      phone: '',
      encounterDate: '12/12/2026',
      diseaseText: 'Malaria fever',
      icd11Code: '1F40',
      outcome: 'treated',
      medicationText: 'Artemether-lumefantrine; Paracetamol',
      medicationDose: '4 tablets',
      medicationFrequency: 'Twice daily',
      medicationDurationDays: 3,
      noMedication: 'no',
      noMedicationReason: '',
      consent_for_context: 'no',
      tobacco_use: '',
      alcohol_use: '',
      last_exercise: '',
      sleep_hours: '',
      last_intercourse: '',
      recent_new_partner: '',
    },
    {
      facilityCode: facility.code,
      hospitalNumber: `${facility.code}-26-10003`,
      patientName: 'SAMPLE Ngozi Eze',
      sex: 'Female',
      dateOfBirth: '',
      ageYears: 48,
      stateName: location.stateName,
      lgaName: location.lgaName,
      ward: '',
      phone: '08030000003',
      encounterDate: '11/12/2026',
      diseaseText: 'Type 2 diabetes',
      icd11Code: '',
      outcome: 'admitted',
      medicationText: 'Metformin; Soluble insulin',
      medicationDose: '500 mg',
      medicationFrequency: 'Twice daily',
      medicationDurationDays: 30,
      noMedication: 'no',
      noMedicationReason: '',
      consent_for_context: 'yes',
      tobacco_use: 'former',
      alcohol_use: 'never',
      last_exercise: 'over_month',
      sleep_hours: '5_6',
      last_intercourse: 'over_six_months',
      recent_new_partner: 'no',
    },
  ];

  const encounterRows: unknown[][] = [
    headers,
    ...examples.map((example) =>
      EXCEL_FIELDS.map((field) => {
        const value = example[String(field.key)];
        return value ?? '';
      }),
    ),
  ];
  const encounterSheet = XLSX.utils.aoa_to_sheet(encounterRows);
  encounterSheet['!cols'] = [
    { wch: 16 }, { wch: 21 }, { wch: 25 }, { wch: 11 }, { wch: 15 },
    { wch: 11 }, { wch: 16 }, { wch: 22 }, { wch: 13 }, { wch: 15 },
    { wch: 16 }, { wch: 26 }, { wch: 13 }, { wch: 13 },
    { wch: 24 }, { wch: 14 }, { wch: 18 }, { wch: 16 }, { wch: 14 },
    { wch: 24 },
    { wch: 22 }, { wch: 16 }, { wch: 16 }, { wch: 19 }, { wch: 14 },
    { wch: 22 }, { wch: 22 },
  ];
  encounterSheet['!autofilter'] = {
    ref: XLSX.utils.encode_range({
      s: { r: 0, c: 0 },
      e: { r: 0, c: headers.length - 1 },
    }),
  };

  const locationSheet = XLSX.utils.aoa_to_sheet([
    ['state', 'lga', 'state_code', 'lga_code'],
    ...NIGERIA_STATES.flatMap((state) =>
      state.lgas.map((lga) => [
        state.name,
        lga.name,
        state.id,
        lga.id,
      ]),
    ),
  ]);
  locationSheet['!cols'] = [{ wch: 24 }, { wch: 28 }, { wch: 14 }, { wch: 18 }];
  locationSheet['!autofilter'] = { ref: 'A1:D777' };

  const icdSheet = XLSX.utils.aoa_to_sheet([
    ['icd11_code', 'short_title', 'icd11_title', 'chapter', 'common_synonyms'],
    ...(meta.icd11 ?? []).map((entry) => [
      entry.code,
      entry.shortTitle,
      entry.title,
      entry.chapter,
      entry.synonyms.join('; '),
    ]),
  ]);
  icdSheet['!cols'] = [
    { wch: 13 }, { wch: 26 }, { wch: 48 }, { wch: 32 }, { wch: 64 },
  ];

  const medicationSheet = XLSX.utils.aoa_to_sheet([
    [
      'medication_code',
      'medication_name',
      'medication_class',
      'form',
      'strengths',
      'route',
      'default_dose',
      'default_frequency',
      'default_duration_days',
      'brand_and_local_aliases',
      'common_icd11_codes',
    ],
    ...MEDICATIONS.map((entry) => [
      entry.code,
      entry.name,
      entry.class,
      entry.form,
      entry.strengths.join('; '),
      entry.route,
      entry.defaultDose,
      entry.defaultFrequency,
      entry.defaultDurationDays,
      entry.aliases.join('; '),
      entry.commonFor.join('; '),
    ]),
  ]);
  medicationSheet['!cols'] = [
    { wch: 15 }, { wch: 34 }, { wch: 34 }, { wch: 14 }, { wch: 22 },
    { wch: 14 }, { wch: 20 }, { wch: 22 }, { wch: 18 }, { wch: 44 },
    { wch: 24 },
  ];
  medicationSheet['!autofilter'] = {
    ref: XLSX.utils.encode_range({
      s: { r: 0, c: 0 },
      e: { r: MEDICATIONS.length, c: 10 },
    }),
  };

  const instructionSheet = XLSX.utils.aoa_to_sheet([
    ['Toplam batch import schema', 'Version 1.0'],
    ['Purpose', 'Upload clean patient encounters to your facility database and aggregate store.'],
    ['How to use', 'Enter one encounter per row on PatientEncounters. Delete the SAMPLE rows before upload.'],
    ['Required columns', 'hospital_number, patient_name, sex, state, lga, encounter_date, disease_text'],
    ['Age rule', 'Provide age_years or date_of_birth. If both are present, age_years is used.'],
    ['Disease rule', 'Write diagnoses in any familiar wording. Toplam normalises to ICD-11. You may also supply a valid icd11_code.'],
    ['Location rule', 'State and LGA must be valid Nigerian administrative areas. Filter Reference_Locations if needed.'],
    ['Offline use', 'The portal stores submissions on this device when the network is unavailable. Open Sync Centre to review and retry.'],
    ['Printed or scanned sheets', 'Print or photograph the sheet with the header row visible, then use the OCR tab. Keep all columns in one clear table and avoid glare.'],
    ['Privacy', 'Raw images and workbooks are parsed on this device. Only structured encounter rows are sent to the facility server.'],
    ['Context consent', 'Set consent_for_context to yes only when the patient agrees to de-identified national context aggregation. Otherwise context answers are ignored.'],
    ['Sensitive context', 'Sexual-health questions (last_intercourse, recent_new_partner) are restricted to patients aged 18+. They are aggregated nationally by quarter, never geotagged, and cells below k=10 are withheld.'],
    ['Observed associations', 'Context associations are descriptive and unadjusted, not causal. Use them to form hypotheses for further study.'],
    ['Prescription rule', 'medication_text accepts one or more medicines from Reference_Medications separated by semicolons. A dose, frequency and duration apply to the row. Set no_medication=yes when a consultation intentionally has no medicine.'],
    ['Prescription aggregation', 'Medicines are linked to the selected ICD-11 diagnosis and aggregated nationally by age band, sex and encounter disposition. Published cells meet k=5, and outcomes are descriptive—not evidence that one medicine is better.'],
    ['Data dictionary', ''],
    ...EXCEL_FIELDS.map((field) => [
      `${field.header}${field.required ? ' (required)' : ''}`,
      field.description,
    ]),
  ]);
  instructionSheet['!cols'] = [{ wch: 36 }, { wch: 100 }];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, encounterSheet, 'PatientEncounters');
  XLSX.utils.book_append_sheet(workbook, locationSheet, 'Reference_Locations');
  XLSX.utils.book_append_sheet(workbook, icdSheet, 'Reference_ICD11');
  XLSX.utils.book_append_sheet(workbook, medicationSheet, 'Reference_Medications');
  XLSX.utils.book_append_sheet(workbook, instructionSheet, 'Instructions');
  workbook.Props = {
    Title: 'Toplam Patient Encounters Import Schema',
    Subject: 'ICD-11 normalized health surveillance',
    Author: 'Toplam Health Intelligence',
    Company: facility.name,
  };
  XLSX.writeFile(
    workbook,
    `toplam-${facility.code.toLowerCase()}-encounter-schema.xlsx`,
  );
}
