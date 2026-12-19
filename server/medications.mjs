import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const catalog = JSON.parse(
  readFileSync(join(root, 'shared', 'medications.json'), 'utf8'),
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

function terms(entry) {
  return [
    entry.code,
    entry.name,
    entry.class,
    entry.form,
    ...(entry.aliases ?? []),
    ...(entry.strengths ?? []),
  ].filter(Boolean);
}

export function listMedications() {
  return catalog;
}

export function getMedicationByCode(code) {
  const normalized = String(code ?? '').trim().toUpperCase();
  if (!normalized) return null;
  return catalog.find((entry) => entry.code.toUpperCase() === normalized) ?? null;
}

export function resolveMedication(input) {
  const text = String(input ?? '').trim();
  if (!text) {
    return { matched: false, confidence: 0, entry: null, input: text };
  }

  const byCode = getMedicationByCode(text);
  if (byCode) {
    return {
      matched: true,
      method: 'medication_code',
      confidence: 1,
      entry: byCode,
      input: text,
    };
  }

  const target = normalize(text);
  for (const entry of catalog) {
    if (terms(entry).some((term) => normalize(term) === target)) {
      return {
        matched: true,
        method: 'exact_medication_term',
        confidence: 1,
        entry,
        input: text,
      };
    }
  }

  const ranked = catalog
    .map((entry) => {
      const score = Math.max(
        ...terms(entry).map((term) => {
          const candidate = normalize(term);
          if (!candidate) return 0;
          if (candidate.includes(target) || target.includes(candidate)) {
            const ratio =
              Math.min(candidate.length, target.length) /
              Math.max(candidate.length, target.length);
            return 0.74 + ratio * 0.22;
          }
          const targetTokens = target.split(' ').filter((item) => item.length > 1);
          const candidateTokens = candidate.split(' ').filter((item) => item.length > 1);
          const overlap = targetTokens.filter((token) => candidateTokens.includes(token)).length;
          return targetTokens.length
            ? (overlap / Math.max(targetTokens.length, candidateTokens.length)) * 0.72
            : 0;
        }),
      );
      return { entry, score };
    })
    .sort((a, b) => b.score - a.score);

  const best = ranked[0];
  if (best && best.score >= 0.76) {
    return {
      matched: true,
      method: best.score >= 0.93 ? 'fuzzy_high' : 'fuzzy_review',
      confidence: Number(best.score.toFixed(2)),
      entry: best.entry,
      input: text,
    };
  }
  return {
    matched: false,
    method: 'unmapped',
    confidence: Number((best?.score ?? 0).toFixed(2)),
    entry: null,
    input: text,
  };
}

export function searchMedications(query, limit = 12) {
  const text = String(query ?? '').trim();
  if (!text) return catalog.slice(0, limit);
  const normalized = normalize(text);
  return catalog
    .map((entry) => {
      const haystack = normalize(terms(entry).join(' '));
      if (!haystack.includes(normalized)) return { entry, score: 0 };
      const starts = normalize(entry.name).startsWith(normalized) ? 1 : 0;
      const overlap = normalized
        .split(' ')
        .filter((token) => token.length > 1 && haystack.includes(token)).length;
      return {
        entry,
        score: starts + overlap / Math.max(1, normalized.split(' ').length),
      };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || a.entry.name.localeCompare(b.entry.name))
    .slice(0, limit)
    .map(({ entry }) => entry);
}
