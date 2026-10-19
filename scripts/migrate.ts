// Applies migrations to the Postgres database in DATABASE_URL (production/staging).
// The local PGlite database migrates itself on start, so this is only needed for Postgres.
import { migrateProduction } from "../src/server/db";

const url = process.env.DATABASE_URL;
if (!url || !/^postgres(ql)?:\/\//.test(url)) {
  console.error("DATABASE_URL skal pege på en Postgres-database (postgres://…).");
  process.exit(1);
}
await migrateProduction(url);
console.log("Migrationer kørt.");
