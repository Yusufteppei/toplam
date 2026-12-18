import { defaultDataDir, openDatabases, rebuildAggregates } from './db.mjs';
import { seedDatabase } from './seed.mjs';

const ctx = openDatabases(defaultDataDir);
for (const table of [
  'encounter_diagnoses',
  'encounters',
  'patients',
  'import_jobs',
  'sync_batches',
  'facilities',
]) {
  ctx.facilityDb.exec(`DELETE FROM ${table}`);
}
ctx.aggregateDb.exec('DELETE FROM surveillance_aggregates');
ctx.aggregateDb.exec('DELETE FROM facility_registry');
const result = seedDatabase(ctx);
rebuildAggregates(ctx);
console.log(JSON.stringify(result, null, 2));
ctx.close();
