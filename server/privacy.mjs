import { AGE_BANDS, PRIVACY_THRESHOLD, VALID_SEXES } from './constants.mjs';

export function getAgeBand(age) {
  const numericAge = Number(age);
  if (!Number.isFinite(numericAge) || numericAge < 0) return null;
  if (numericAge <= 4) return '0-4';
  if (numericAge <= 9) return '5-9';
  if (numericAge <= 17) return '10-17';
  if (numericAge <= 29) return '18-29';
  if (numericAge <= 44) return '30-44';
  if (numericAge <= 59) return '45-59';
  return '60+';
}

export function normalizeSex(value) {
  const text = String(value ?? '').trim().toLowerCase();
  if (['f', 'female', 'woman', 'girl'].includes(text)) return 'female';
  if (['m', 'male', 'man', 'boy'].includes(text)) return 'male';
  if (['other', 'non-binary', 'nonbinary'].includes(text)) return 'other';
  if (!text) return 'unknown';
  return VALID_SEXES.includes(text) ? text : 'unknown';
}

export function ageFromDateOfBirth(dateOfBirth, referenceDate = new Date()) {
  if (!dateOfBirth) return null;
  const dob = new Date(dateOfBirth);
  if (Number.isNaN(dob.getTime()) || dob > referenceDate) return null;
  let age = referenceDate.getFullYear() - dob.getFullYear();
  const monthDelta = referenceDate.getMonth() - dob.getMonth();
  if (
    monthDelta < 0 ||
    (monthDelta === 0 && referenceDate.getDate() < dob.getDate())
  ) {
    age -= 1;
  }
  return Math.max(age, 0);
}

export function isSuppressed(count, threshold = PRIVACY_THRESHOLD) {
  const numeric = Number(count);
  return numeric > 0 && numeric < threshold;
}

export function sanitizeAggregateCells(rows, threshold = PRIVACY_THRESHOLD) {
  let suppressedCells = 0;
  const safeRows = [];
  for (const row of rows) {
    const count = Number(row.cases ?? row.case_count ?? 0);
    if (!Number.isFinite(count) || count <= 0) continue;
    if (isSuppressed(count, threshold)) {
      suppressedCells += 1;
      continue;
    }
    safeRows.push({ ...row, cases: count });
  }
  return { safeRows, suppressedCells };
}

export function isValidAgeBand(value) {
  return AGE_BANDS.includes(value);
}

export function monthKey(date = new Date()) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function shiftMonth(key, offset) {
  const [year, month] = key.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1 + offset, 1));
  return monthKey(date);
}

export function lastNMonths(count, endDate = new Date()) {
  const current = monthKey(endDate);
  return Array.from({ length: count }, (_, index) =>
    shiftMonth(current, index - count + 1),
  );
}

export function clampInt(value, min, max, fallback) {
  const numeric = Number.parseInt(String(value ?? ''), 10);
  if (!Number.isFinite(numeric)) return fallback;
  return Math.min(Math.max(numeric, min), max);
}
