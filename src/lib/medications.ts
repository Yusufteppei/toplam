import medicationCatalog from '../../shared/medications.json';
import type { MedicationEntry } from '../types';

export const MEDICATIONS: MedicationEntry[] = medicationCatalog as MedicationEntry[];

export function getMedicationByCode(code: string): MedicationEntry | null {
  const normalized = code.trim().toUpperCase();
  if (!normalized) return null;
  return MEDICATIONS.find((entry) => entry.code.toUpperCase() === normalized) ?? null;
}

export function resolveMedicationLocal(input: string): MedicationEntry | null {
  const text = input.trim().toLowerCase();
  if (!text) return null;
  const direct = MEDICATIONS.find((entry) => entry.code.toLowerCase() === text);
  if (direct) return direct;
  const normalized = text.replace(/[^a-z0-9]+/g, ' ').trim();
  for (const entry of MEDICATIONS) {
    const terms = [entry.code, entry.name, ...entry.aliases];
    if (
      terms.some(
        (term) =>
          term
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, ' ')
            .trim() === normalized,
      )
    ) {
      return entry;
    }
  }
  return null;
}

export function suggestMedicationsForDiagnosis(diseaseCode: string): MedicationEntry[] {
  if (!diseaseCode) return [];
  return MEDICATIONS.filter((entry) => entry.commonFor.includes(diseaseCode));
}
