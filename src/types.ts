export type Sex = 'female' | 'male' | 'other' | 'unknown';

export interface Icd11Entry {
  code: string;
  title: string;
  shortTitle: string;
  chapter: string;
  synonyms: string[];
}

export interface MedicationEntry {
  code: string;
  name: string;
  class: string;
  form: string;
  strengths: string[];
  route: string;
  defaultDose: string;
  defaultFrequency: string;
  defaultDurationDays: number;
  aliases: string[];
  commonFor: string[];
}

export interface ContextQuestion {
  key: string;
  label: string;
  shortLabel: string;
  description: string;
  sensitive: boolean;
  minAge: number;
  answers: Array<{
    value: string;
    label: string;
  }>;
}

export interface Facility {
  id: string;
  code: string;
  name: string;
  facilityType: string;
  ownership: string;
  stateCode: string;
  stateName: string;
  lgaCode: string;
  lgaName: string;
  active: boolean;
}

export interface StateSummary {
  id: string;
  name: string;
  code: string;
  lgaCount: number;
}

export interface MetaResponse {
  facilities: Facility[];
  states: StateSummary[];
  icd11: Icd11Entry[];
  medications: MedicationEntry[];
  privacyThreshold: number;
  excelSchemaVersion: string;
  supportedImports: {
    tabular: string[];
    images: string[];
  };
}

export interface AdminOverview {
  meta: {
    generatedAt: string;
    privacyThreshold: number;
    months: number;
    periodStart: string;
    periodEnd: string;
    synthetic: boolean;
    filters: {
      stateCode: string | null;
      lgaCode: string | null;
      diseaseCode: string | null;
      sex: string | null;
      ageBand: string | null;
    };
  };
  summary: {
    totalCases: number;
    facilitiesReporting: number;
    statesReporting: number;
    lgasReporting: number;
    diseasesReporting: number;
    suppressedCells: number;
    lastUpdated: string | null;
  };
  monthlyTrend: Array<{
    month: string;
    label: string;
    cases: number | null;
    suppressed: boolean;
    noData: boolean;
  }>;
  topDiseases: Array<{
    code: string;
    title: string;
    cases: number;
    share: number;
  }>;
  byState: Array<{
    stateCode: string;
    stateName: string;
    cases: number;
    lgasReporting: number;
    share: number;
  }>;
  byLga: Array<{
    lgaCode: string;
    lgaName: string;
    stateName?: string;
    cases: number;
  }>;
  ageBands: Array<{
    ageBand: string;
    cases: number | null;
    suppressed: boolean;
  }>;
  sexSplit: Array<{
    sex: Sex;
    cases: number | null;
    suppressed: boolean;
  }>;
  signals: Array<{
    diseaseTitle: string;
    stateName: string;
    cases: number;
  }>;
  privacyNote: string;
}

export interface ContextDistribution {
  value: string;
  label: string;
  cases: number;
  share: number;
  nationalShare?: number | null;
  nationalCases?: number | null;
  differencePoints?: number | null;
}

export interface AdminContextCorrelations {
  meta: {
    threshold: number;
    months: number;
    periodStart: string;
    periodEnd: string;
    quarters: string[];
    grain: string;
    geography: string;
  };
  questions: Array<
    ContextQuestion & {
      answers: ContextDistribution[];
      safeTotal: number;
      suppressedAnswers: number;
    }
  >;
  selectedDisease: {
    diseaseCode: string;
    diseaseTitle: string;
    questions: Record<
      string,
      {
        answers: ContextDistribution[];
        safeTotal: number;
        suppressedAnswers: number;
      }
    >;
  } | null;
  signals: Array<{
    diseaseCode: string;
    diseaseTitle: string;
    questionKey: string;
    questionLabel: string;
    answerKey: string;
    answerLabel: string;
    diseaseCases: number;
    diseaseTotal: number;
    diseaseShare: number;
    nationalCases?: number | null;
    nationalShare?: number | null;
    differencePoints: number;
    direction: 'higher' | 'lower';
  }>;
  privacyNote: string;
}

export interface PrescriptionCombination {
  diseaseCode: string;
  diseaseTitle: string;
  medicationCode: string;
  medicationName: string;
  medicationClass: string;
  routineCases: number;
  escalatedCases: number;
  totalCases: number;
  routineShare: number;
  baselineShare: number | null;
  differencePoints: number | null;
}

export interface PrescriptionDemographyRow {
  ageBand: string;
  sex: Sex;
  routineCases: number;
  escalatedCases: number;
  totalCases: number;
  routineShare: number;
  baselineShare: number | null;
  differencePoints: number | null;
}

export interface AdminPrescriptionIntelligence {
  meta: {
    threshold: number;
    months: number;
    periodStart: string;
    periodEnd: string;
    quarters: string[];
    grain: string;
    geography: string;
    filters: {
      diseaseCode: string | null;
      medicationCode: string | null;
    };
  };
  summary: {
    safeCombinations: number;
    medicationsObserved: number;
    diagnosesCovered: number;
    suppressedDemographyCells: number;
  };
  combinations: PrescriptionCombination[];
  selected: {
    diseaseCode: string;
    diseaseTitle: string;
    medicationCode: string;
    medicationName: string;
    medicationClass: string;
    routineCases: number;
    escalatedCases: number;
    totalCases: number;
    routineShare: number;
    demography: PrescriptionDemographyRow[];
    suppressedDemographyCells: number;
  } | null;
  privacyNote: string;
  analyticNote: string;
}

export interface FacilityOverview {
  facility: Facility;
  stats: {
    totalPatients: number;
    totalEncounters: number;
    thisMonthEncounters: number;
    mappingRate: number;
    encountersWithPrescriptions: number;
    prescriptionDocumentationRate: number;
  };
  topDiseases: Array<{
    code: string;
    title: string;
    cases: number;
  }>;
  monthlyTrend: Array<{
    month: string;
    label: string;
    cases: number;
  }>;
  recentEncounters: Array<{
    id: string;
    encounterDate: string;
    source: string;
    outcome: string;
    hospitalNumber: string;
    patientName: string;
    ageYears: number;
    sex: Sex;
    icd11Code: string;
    icd11Title: string;
    originalText: string;
    mappingMethod: string;
    mappingConfidence: number;
    prescriptionSummary: string | null;
    prescriptionCount: number;
  }>;
  sourceMix: Array<{
    source: string;
    cases: number;
  }>;
  recentImports: Array<{
    id: string;
    source: string;
    fileLabel: string;
    totalRows: number;
    acceptedRows: number;
    rejectedRows: number;
    mappedRows: number;
    createdAt: string;
  }>;
  recentSyncs: Array<{
    id: string;
    source: string;
    recordCount: number;
    acceptedCount: number;
    rejectedCount: number;
    status: string;
    receivedAt: string;
  }>;
}

export interface PatientRow {
  id: string;
  hospitalNumber: string;
  fullName: string;
  ageYears: number;
  sex: Sex;
  stateName: string;
  lgaName: string;
  ward: string | null;
  updatedAt: string;
  lastVisit: string | null;
  latestIcd11Code: string | null;
  latestIcd11Title: string | null;
  latestPrescription: string | null;
  prescriptionCount: number;
}

export interface PatientResponse {
  facility: Facility;
  patients: PatientRow[];
  total: number;
}

export interface FacilityPrescriptionHistoryRow {
  id: string;
  encounterId: string;
  patientName: string;
  hospitalNumber: string;
  ageYears: number;
  sex: Sex;
  encounterDate: string;
  outcome: string;
  diagnosisCode: string;
  diagnosisTitle: string;
  medicationCode: string;
  medicationName: string;
  medicationClass: string;
  dose: string | null;
  frequency: string | null;
  route: string | null;
  durationDays: number | null;
  quantity: string | null;
}

export interface FacilityPrescriptionHistory {
  facility: Facility;
  summary: {
    totalPrescriptionItems: number;
    encountersWithPrescriptions: number;
    encountersWithoutMedication: number;
    encountersNotRecorded: number;
    totalEncounters: number;
    documentationRate: number;
  };
  history: FacilityPrescriptionHistoryRow[];
  total: number;
}

export interface EncounterPayload {
  patient: {
    hospitalNumber: string;
    fullName: string;
    dateOfBirth?: string;
    ageYears: number;
    sex: Sex;
    phone?: string;
    stateCode: string;
    stateName: string;
    lgaCode: string;
    lgaName: string;
    ward?: string;
  };
  encounter: {
    encounterDate: string;
    outcome: string;
    source: string;
  };
  diagnoses: Array<{
    originalText: string;
    icd11Code: string;
  }>;
  prescriptions?: Array<{
    medicationCode: string;
    diagnosisCode?: string;
    dose?: string;
    frequency?: string;
    route?: string;
    durationDays?: number | null;
    quantity?: string;
  }>;
  noMedication?: boolean;
  noMedicationReason?: string;
  contextConsent?: boolean;
  context?: Record<string, string>;
}

export interface ImportRow {
  id: string;
  rowNumber: number;
  include: boolean;
  hospitalNumber: string;
  patientName: string;
  dateOfBirth: string;
  ageYears: number | null;
  sex: Sex;
  stateName: string;
  stateCode: string;
  lgaName: string;
  lgaCode: string;
  ward: string;
  phone: string;
  encounterDate: string;
  diseaseText: string;
  icd11Code: string;
  icd11Title: string;
  mappingMethod: string;
  mappingConfidence: number;
  outcome: string;
  medicationText: string;
  medications: Array<{
    medicationCode: string;
    medicationName: string;
    dose: string;
    frequency: string;
    route: string;
    durationDays: number | null;
  }>;
  noMedication: boolean;
  noMedicationReason: string;
  contextConsent: boolean;
  context: Record<string, string>;
  issues: string[];
  warnings: string[];
  rawText?: string;
  includeInImport: boolean;
}

export interface QueueItem {
  id: string;
  facilityId: string;
  createdAt: string;
  source: 'manual' | 'excel' | 'ocr_scan' | 'csv';
  label: string;
  payload: EncounterPayload;
  status: 'pending' | 'needs_attention';
  attempts: number;
  lastError?: string;
}

export interface SyncResponse {
  results: Array<{
    id: string;
    ok: boolean;
    duplicate?: boolean;
    encounterId?: string;
    error?: string;
  }>;
  accepted: number;
  rejected: number;
  syncedAt: string;
}
