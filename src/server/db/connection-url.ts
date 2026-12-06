type DatabaseVariable = "DATABASE_URL" | "DATABASE_URL_DIRECT";

export function readDatabaseUrl(variable: DatabaseVariable) {
  const value = process.env[variable];
  if (!value) return undefined;

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${variable} must be a PostgreSQL connection URL.`);
  }

  if (url.protocol !== "postgresql:" && url.protocol !== "postgres:") {
    throw new Error(`${variable} must be a PostgreSQL connection URL.`);
  }

  if (url.hostname.endsWith(".neon.tech")) {
    const pooled = url.hostname.split(".")[0].endsWith("-pooler");
    if (variable === "DATABASE_URL" && !pooled) {
      throw new Error("DATABASE_URL must use Neon’s pooled endpoint.");
    }
    if (variable === "DATABASE_URL_DIRECT" && pooled) {
      throw new Error("DATABASE_URL_DIRECT must use Neon’s direct endpoint.");
    }

    const sslMode = url.searchParams.get("sslmode");
    if (sslMode && sslMode !== "require" && sslMode !== "verify-full") {
      throw new Error(
        `${variable} must use sslmode=require or verify-full for Neon.`,
      );
    }
    if (!sslMode) url.searchParams.set("sslmode", "verify-full");
  }

  return url.toString();
}
