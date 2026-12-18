import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const catalog = JSON.parse(
  readFileSync(join(root, 'shared', 'icd11.json'), 'utf8'),
);

function normalize(value) {
  return String(value ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

function tokens(value) {
  return normalize(value)
    .split(' ')
    .filter((token) => token && token.length > 1);
}

function levenshtein(a, b) {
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

function similarity(a, b) {
  const left = normalize(a);
  const right = normalize(b);
  if (!left || !right) return 0;
  if (left === right) return 1;
  const distance = levenshtein(left, right);
  const editScore = 1 - distance / Math.max(left.length, right.length);
  const aTokens = new Set(tokens(left));
  const bTokens = new Set(tokens(right));
  const overlap = [...aTokens].filter((token) => bTokens.has(token)).length;
  const tokenScore = aTokens.size + bTokens.size
    ? (2 * overlap) / (aTokens.size + bTokens.size)
    : 0;
  const containedBonus =
    left.includes(right) || right.includes(left)
      ? 0.12 * (Math.min(left.length, right.length) / Math.max(left.length, right.length))
      : 0;
  return Math.min(1, editScore * 0.58 + tokenScore * 0.42 + containedBonus);
}

function catalogTerms(entry) {
  return [
    entry.code,
    entry.title,
    entry.shortTitle,
    ...(entry.synonyms ?? []),
  ].filter(Boolean);
}

export function listIcd11() {
  return catalog;
}

export function getIcd11ByCode(code) {
  const normalized = String(code ?? '').trim().toUpperCase();
  if (!normalized) return null;
  return (
    catalog.find((entry) => entry.code.toUpperCase() === normalized) ??
    catalog.find((entry) => normalized.startsWith(`${entry.code.toUpperCase()}.`)) ??
    null
  );
}

export function resolveDiagnosis(input) {
  const text = String(input ?? '').trim();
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

  const codeEntry = getIcd11ByCode(text);
  if (codeEntry) {
    return {
      matched: true,
      method: 'icd11_code',
      confidence: 1,
      entry: codeEntry,
      alternatives: [],
      input: text,
    };
  }

  const normalizedInput = normalize(text);
  for (const entry of catalog) {
    const terms = catalogTerms(entry);
    if (terms.some((term) => normalize(term) === normalizedInput)) {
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

  const ranked = catalog
    .map((entry) => {
      const score = Math.max(
        ...catalogTerms(entry).map((term) => similarity(text, term)),
      );
      return { entry, score };
    })
    .sort((a, b) => b.score - a.score);

  const best = ranked[0];
  const alternatives = ranked.slice(1, 4).map(({ entry, score }) => ({
    code: entry.code,
    title: entry.title,
    shortTitle: entry.shortTitle,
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
      ? [{ ...best.entry, confidence: Number(best.score.toFixed(2)) }, ...alternatives].slice(0, 4)
      : [],
    input: text,
  };
}

export function searchIcd11(query, limit = 12) {
  const text = String(query ?? '').trim();
  if (!text) return catalog.slice(0, limit);
  return catalog
    .map((entry) => ({
      entry,
      score: Math.max(
        ...catalogTerms(entry).map((term) => similarity(text, term)),
      ),
    }))
    .filter(({ score }) => score > 0.15)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ entry }) => entry);
}
