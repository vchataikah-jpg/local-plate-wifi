import { readdir, readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";

const databaseUrl = process.env.DATABASE_URL?.trim() ?? "";

const globalForDb = globalThis as unknown as {
  wifihubPool?: pg.Pool;
  wifihubLocal?: Promise<PGlite>;
};

export type Row = Record<string, unknown>;
export type Query = <T = Row>(text: string, params?: unknown[]) => Promise<T[]>;

export async function sql<T = Row>(text: string, params: unknown[] = []): Promise<T[]> {
  if (databaseUrl !== "") {
    globalForDb.wifihubPool ??= new pg.Pool({ connectionString: databaseUrl, max: 5 });
    return (await globalForDb.wifihubPool.query(text, params)).rows as T[];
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
  const files = (await readdir("migrations").catch(() => [] as string[]))
    .filter((file) => file.endsWith(".sql"))
    .sort();
  for (const file of files) {
    await db.exec(await readFile(`migrations/${file}`, "utf8"));
  }
  return db;
}

export async function transaction<T>(fn: (query: Query) => Promise<T>): Promise<T> {
  if (databaseUrl !== "") {
    globalForDb.wifihubPool ??= new pg.Pool({ connectionString: databaseUrl, max: 5 });
    const client = await globalForDb.wifihubPool.connect();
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
