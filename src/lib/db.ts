import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";

const databaseUrl = process.env.DATABASE_URL?.trim() ?? "";

const globalForDb = globalThis as unknown as {
  wifihubPool?: pg.Pool;
  wifihubLocal?: Promise<PGlite>;
};

function poolConfig(): pg.PoolConfig {
  const remote = !/localhost|127\.0\.0\.1/.test(databaseUrl);
  return {
    connectionString: databaseUrl,
    max: process.env.VERCEL ? 1 : 5,
    ssl: remote && !/sslmode=disable/.test(databaseUrl) ? { rejectUnauthorized: false } : undefined,
  };
}

function pool(): pg.Pool {
  globalForDb.wifihubPool ??= new pg.Pool(poolConfig());
  return globalForDb.wifihubPool;
}

export type Row = Record<string, unknown>;
export type Query = <T = Row>(text: string, params?: unknown[]) => Promise<T[]>;

export async function sql<T = Row>(text: string, params: unknown[] = []): Promise<T[]> {
  if (databaseUrl !== "") {
    return (await pool().query(text, params)).rows as T[];
  }
  const db = await localDb();
  return (await db.query<T>(text, params)).rows;
}

async function localDb(): Promise<PGlite> {
  globalForDb.wifihubLocal ??= startLocal().catch((error: unknown) => {
    globalForDb.wifihubLocal = undefined;
    throw error;
  });
  return globalForDb.wifihubLocal;
}

async function startLocal(): Promise<PGlite> {
  const db = new PGlite();
  const directory = path.join(process.cwd(), "migrations");
  const files = (await readdir(directory)).filter((file) => file.endsWith(".sql")).sort();
  if (files.length === 0) throw new Error("Database migrations were not found.");
  for (const file of files) {
    await db.exec(await readFile(path.join(directory, file), "utf8"));
  }
  return db;
}

export async function transaction<T>(fn: (query: Query) => Promise<T>): Promise<T> {
  if (databaseUrl !== "") {
    const client = await pool().connect();
    try {
      await client.query("begin");
      const query: Query = async <T = Row>(text: string, params: unknown[] = []) =>
        (await client.query(text, params)).rows as T[];
      const result = await fn(query);
      await client.query("commit");
      return result;
    } catch (error) {
      await client.query("rollback");
      throw error;
    } finally {
      client.release();
    }
  }
  const db = await localDb();
  return db.transaction(async (tx) => {
    const query: Query = async <T = Row>(text: string, params: unknown[] = []) =>
      (await tx.query<T>(text, params)).rows;
    return fn(query);
  });
}
