import "server-only";

import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { readDatabaseUrl } from "./connection-url";

let database: ReturnType<typeof drizzle> | undefined;

export function getDatabase() {
  if (database) return database;

  const connectionString = readDatabaseUrl("DATABASE_URL");
  if (!connectionString) {
    throw new Error("Set DATABASE_URL before using the database.");
  }

  const pool = new Pool({
    connectionString,
    max: 3,
    connectionTimeoutMillis: 5000,
    idleTimeoutMillis: 10_000,
  });
  pool.on("error", () =>
    console.error("An idle PostgreSQL connection failed."),
  );
  database = drizzle({ client: pool });
  return database;
}
