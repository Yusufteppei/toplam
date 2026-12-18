import nigeriaLocations from '../../shared/nigeria-locations.json';

export interface LocationLga {
  id: string;
  name: string;
  code?: string;
}

export interface LocationState {
  id: string;
  code?: string;
  name: string;
  lgas: LocationLga[];
}

export const NIGERIA_STATES = nigeriaLocations as LocationState[];

const STATE_ALIASES: Record<string, string> = {
  abuja: 'FCT',
  'fct abuja': 'FCT',
  'federal capital territory': 'FCT',
  'federal capital territory abuja': 'FCT',
  'akwa-ibom': 'Akwa Ibom',
  'cross-river': 'Cross River',
};

export function normalizeLocationText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/[^a-z0-9 ]+/g, '')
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

function fuzzyFind<T extends { name: string }>(
  items: T[],
  input: string,
  threshold = 0.82,
): T | null {
  const query = normalizeLocationText(input);
  if (!query) return null;
  const exact = items.find(
    (item) => normalizeLocationText(item.name) === query,
  );
  if (exact) return exact;
  let best: T | null = null;
  let bestScore = 0;
  for (const item of items) {
    const candidate = normalizeLocationText(item.name);
    const score =
      1 -
      levenshtein(query, candidate) /
        Math.max(query.length, candidate.length);
    if (score > bestScore) {
      best = item;
      bestScore = score;
    }
  }
  return bestScore >= threshold ? best : null;
}

export function findState(input: string) {
  if (!input) return null;
  const aliased = STATE_ALIASES[normalizeLocationText(input)];
  const value = aliased ?? input;
  const normalized = normalizeLocationText(value);
  return (
    NIGERIA_STATES.find(
      (state) =>
        normalizeLocationText(state.name) === normalized ||
        normalizeLocationText(state.id) === normalized ||
        normalizeLocationText(state.code ?? '') === normalized,
    ) ??
    fuzzyFind(NIGERIA_STATES, value, 0.84) ??
    null
  );
}

export function findLga(stateIdOrName: string, input: string) {
  if (!input) return null;
  const state =
    NIGERIA_STATES.find((item) => item.id === stateIdOrName) ??
    findState(stateIdOrName);
  if (!state) return null;
  const normalized = normalizeLocationText(input);
  return (
    state.lgas.find(
      (lga) =>
        normalizeLocationText(lga.name) === normalized ||
        normalizeLocationText(lga.id) === normalized ||
        normalizeLocationText(lga.code ?? '') === normalized,
    ) ??
    fuzzyFind(state.lgas, input, 0.82) ??
    null
  );
}

export function getLgaChoices(stateId: string) {
  const state = NIGERIA_STATES.find((item) => item.id === stateId);
  return (state?.lgas ?? []).map((lga) => ({
    value: lga.id,
    label: lga.name,
  }));
}
