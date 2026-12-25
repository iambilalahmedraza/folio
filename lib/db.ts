import { mkdirSync } from "node:fs";
import { SCHEMA_SQL } from "./schema";

/** The small surface shared by node-postgres and PGlite. */
export interface Db {
  query<T>(sql: string, params?: unknown[]): Promise<{ rows: T[] }>;
}

async function connect(): Promise<Db> {
  const url = process.env.DATABASE_URL;

  if (url) {
    const { Pool } = await import("pg");
    const pool = new Pool({ connectionString: url, max: 5 });
    // Without a listener, a dropped idle connection would crash the process.
    pool.on("error", (error) => console.error("Idle database connection failed", error));
    await pool.query(SCHEMA_SQL);
    return pool as unknown as Db;
  }

  if (process.env.VERCEL) {
    throw new Error("DATABASE_URL must be set: the deployed filesystem is not persistent.");
  }

  const { PGlite } = await import("@electric-sql/pglite");
  mkdirSync(".data", { recursive: true });
  const db = new PGlite(".data/pglite");
  await db.exec(SCHEMA_SQL);
  return db as unknown as Db;
}

// Kept on globalThis so dev reloads and separate route bundles share one connection.
const store = globalThis as typeof globalThis & { __db?: Promise<Db> };

export function getDb(): Promise<Db> {
  store.__db ??= connect().catch((error) => {
    store.__db = undefined; // let the next request retry
    throw error;
  });
  return store.__db;
}
