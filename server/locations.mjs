import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const states = JSON.parse(
  readFileSync(join(root, 'shared', 'nigeria-locations.json'), 'utf8'),
);

export function getLocationStates() {
  return states;
}

const STATE_ALIASES = new Map([
  ['abuja', 'FCT'],
  ['fct abuja', 'FCT'],
  ['federal capital territory', 'FCT'],
  ['federal capital territory abuja', 'FCT'],
  ['akwa-ibom', 'Akwa Ibom'],
  ['cross-river', 'Cross River'],
  ['nasarawa', 'Nasarawa'],
]);

function clean(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ');
}

const stateByLookup = new Map();
for (const state of states) {
  stateByLookup.set(clean(state.name), state);
  stateByLookup.set(clean(state.id), state);
  stateByLookup.set(clean(state.code), state);
}
for (const [alias, target] of STATE_ALIASES) {
  const state = states.find((item) => item.name === target);
  if (state) stateByLookup.set(clean(alias), state);
}

export function listStates() {
  return states.map(({ id, name, code, lgas }) => ({
    id,
    name,
    code,
    lgaCount: lgas.length,
  }));
}

export function findState(value) {
  if (!value) return null;
  return stateByLookup.get(clean(value)) ?? null;
}

export function findLga(stateInput, lgaInput) {
  const state =
    typeof stateInput === 'object' && stateInput
      ? stateInput
      : findState(stateInput);
  if (!state || !lgaInput) return null;
  const input = clean(lgaInput);
  const matches = state.lgas.find(
    (lga) =>
      clean(lga.name) === input ||
      clean(lga.id) === input ||
      clean(lga.code) === input,
  );
  return matches ?? null;
}

export function resolveLocation({ stateCode, stateName, lgaCode, lgaName }) {
  const state = findState(stateCode) ?? findState(stateName);
  if (!state) {
    return { error: 'State could not be matched to a Nigerian state.' };
  }
  const lga =
    findLga(state, lgaCode) ??
    findLga(state, lgaName) ??
    (lgaName ? null : state.lgas[0]);
  if (!lga) {
    return {
      error: `Local government area "${lgaName || lgaCode || ''}" was not found in ${state.name}.`,
    };
  }
  return {
    stateCode: state.id,
    stateName: state.name,
    lgaCode: lga.id,
    lgaName: lga.name,
  };
}
