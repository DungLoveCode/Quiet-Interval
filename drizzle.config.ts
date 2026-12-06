import { loadEnvConfig } from "@next/env";
import { defineConfig } from "drizzle-kit";
import { readDatabaseUrl } from "./src/server/db/connection-url";

loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production");

const url = readDatabaseUrl("DATABASE_URL_DIRECT");

export default defineConfig({
  dialect: "postgresql",
  schema: [
    "./src/server/db/schema.ts",
    "./src/server/db/auth-schema.ts",
    "./src/server/db/focus-stats-schema.ts",
  ],
  out: "./drizzle",
  ...(url ? { dbCredentials: { url } } : {}),
});
