import icdCatalog from '../../shared/icd11.json';
import type { Icd11Entry } from '../types';

export const ICD11_CATALOG = icdCatalog as Icd11Entry[];

export interface ResolutionResult {
  matched: boolean;
  method: string;
  confidence: number;
  entry: Icd11Entry | null;
  alternatives: Array<Icd11Entry & { confidence?: number }>;
  input: string;
}

function normalize(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

function tokenize(value: string): string[] {
  return normalize(value)
    .split(' ')
    .filter((token) => token.length > 1);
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
      const cost = left[i - 1] === right[j - 1] ? 0 : 1;
      previous[j] = Math.min(
        previous[j] + 1,
        previous[j - 1] + 1,
        diagonal + cost,
      );
      diagonal = saved;
    }
  }
  return previous[right.length];
}

export function similarity(a: string, b: string): number {
  const left = normalize(a);
  const right = normalize(b);
  if (!left || !right) return 0;
  if (left === right) return 1;
  const editScore =
    1 - levenshtein(left, right) / Math.max(left.length, right.length);
  const aTokens = new Set(tokenize(left));
  const bTokens = new Set(tokenize(right));
  const overlap = [...aTokens].filter((token) => bTokens.has(token)).length;
  const tokenScore =
    aTokens.size + bTokens.size
      ? (2 * overlap) / (aTokens.size + bTokens.size)
      : 0;
  const containedBonus =
    left.includes(right) || right.includes(left)
      ? 0.12 *
        (Math.min(left.length, right.length) /
          Math.max(left.length, right.length))
      : 0;
  return Math.min(1, editScore * 0.58 + tokenScore * 0.42 + containedBonus);
}

function terms(entry: Icd11Entry): string[] {
  return [entry.code, entry.title, entry.shortTitle, ...entry.synonyms];
}

export function getIcd11ByCode(code: string): Icd11Entry | null {
  const normalized = code.trim().toUpperCase();
  if (!normalized) return null;
  return (
    ICD11_CATALOG.find((item) => item.code.toUpperCase() === normalized) ??
    ICD11_CATALOG.find((item) =>
      normalized.startsWith(`${item.code.toUpperCase()}.`),
    ) ??
    null
  );
}

export function searchIcd11(
  query: string,
  limit = 10,
): Array<Icd11Entry & { score: number }> {
  const text = query.trim();
  if (!text) {
    return ICD11_CATALOG.slice(0, limit).map((entry) => ({
      ...entry,
      score: 0,
    }));
  }
  return ICD11_CATALOG.map((entry) => ({
    ...entry,
    score: Math.max(...terms(entry).map((term) => similarity(text, term))),
  }))
    .filter((entry) => entry.score > 0.16)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export function resolveDiagnosisLocal(input: string): ResolutionResult {
  const text = input.trim();
  if (!text) {
    return {
      matched: false,
      method: 'unmapped',
      confidence: 0,
      entry: null,
      alternatives: [],
      input: text,
    };
  }

  const byCode = getIcd11ByCode(text);
  if (byCode) {
    return {
      matched: true,
      method: 'icd11_code',
      confidence: 1,
      entry: byCode,
      alternatives: [],
      input: text,
    };
  }

  const normalizedInput = normalize(text);
  for (const entry of ICD11_CATALOG) {
    if (terms(entry).some((term) => normalize(term) === normalizedInput)) {
      return {
        matched: true,
        method: 'exact_synonym',
        confidence: 1,
        entry,
        alternatives: [],
        input: text,
      };
    }
  }

  const ranked = ICD11_CATALOG.map((entry) => ({
    entry,
    score: Math.max(...terms(entry).map((term) => similarity(text, term))),
  })).sort((a, b) => b.score - a.score);

  const best = ranked[0];
  const alternatives = ranked.slice(1, 4).map(({ entry, score }) => ({
    ...entry,
    confidence: Number(score.toFixed(2)),
  }));

  if (best && best.score >= 0.72) {
    return {
      matched: true,
      method: best.score >= 0.94 ? 'fuzzy_high' : 'fuzzy_review',
      confidence: Number(best.score.toFixed(2)),
      entry: best.entry,
      alternatives,
      input: text,
    };
  }

  return {
    matched: false,
    method: 'unmapped',
    confidence: Number((best?.score ?? 0).toFixed(2)),
    entry: null,
    alternatives: best
      ? [
          { ...best.entry, confidence: Number(best.score.toFixed(2)) },
          ...alternatives,
        ].slice(0, 4)
      : [],
    input: text,
  };
}
