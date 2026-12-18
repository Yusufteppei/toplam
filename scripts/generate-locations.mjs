import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getStates } from 'nigeria-location-kit';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const idOverrides = new Map([
  ['Katsina|Kankia', 'NG-KAT-KNK'],
  ['Rivers|Opobo/Nkoro', 'NG-RIV-OPN'],
]);
const nameOverrides = new Map([
  ['Lagos|Ifako-Ijaye', 'Ifako-Ijaiye'],
]);

const seenIds = new Set();
const states = getStates().map((state) => {
  const seenNames = new Set();
  const lgas = state.lgas
    .filter((lga) => {
      if (state.name === 'Lagos' && lga.name === 'Okota') return false;
      const key = lga.name.toLowerCase();
      if (seenNames.has(key)) return false;
      seenNames.add(key);
      return true;
    })
    .map((lga) => {
      const name = nameOverrides.get(`${state.name}|${lga.name}`) ?? lga.name;
      let id =
        idOverrides.get(`${state.name}|${lga.name}`) ??
        lga.id ??
        `NG-${state.code}-${name.replace(/[^A-Za-z0-9]/g, '').slice(0, 3).toUpperCase()}`;
      if (seenIds.has(id)) {
        throw new Error(`Duplicate LGA id generated: ${id} (${state.name}/${name})`);
      }
      seenIds.add(id);
      return {
        id,
        name,
        code: lga.code ?? id.split('-').at(-1),
      };
    });
  return {
    id: state.id,
    code: state.code ?? state.id.replace(/^NG-/, ''),
    name: state.name,
    lgas,
  };
});

const lgaCount = states.reduce((total, state) => total + state.lgas.length, 0);
if (states.length !== 37 || lgaCount !== 774) {
  throw new Error(
    `Expected 37 states and 774 LGAs, received ${states.length} states and ${lgaCount} LGAs.`,
  );
}

const output = join(root, 'shared', 'nigeria-locations.json');
writeFileSync(output, `${JSON.stringify(states, null, 2)}\n`);
console.log(`Wrote ${states.length} states and ${lgaCount} LGAs to ${output}`);
