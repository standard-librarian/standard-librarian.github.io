import { config } from "dotenv";

// Load .env.local so TURSO_DATABASE_URL and TURSO_AUTH_TOKEN are available
config({ path: ".env.local" });

// Fall back to an isolated per-worker in-memory libSQL DB when running tests locally without Turso creds
if (!process.env.TURSO_DATABASE_URL) {
  process.env.TURSO_DATABASE_URL = ":memory:";
}
