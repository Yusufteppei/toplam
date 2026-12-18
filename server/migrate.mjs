import { defaultDataDir, openDatabases } from './db.mjs';

const ctx = openDatabases(process.env.TOPLAM_DATA_DIR || defaultDataDir);
const facilityMigrations = ctx.facilityDb
  .prepare('SELECT name, applied_at FROM schema_migrations ORDER BY name')
  .all();
const aggregateMigrations = ctx.aggregateDb
  .prepare('SELECT name, applied_at FROM schema_migrations ORDER BY name')
  .all();

console.log(
  JSON.stringify(
    {
      ok: true,
      dataDir: ctx.dataDir,
      facility: facilityMigrations,
      aggregate: aggregateMigrations,
    },
    null,
    2,
  ),
);
ctx.close();
