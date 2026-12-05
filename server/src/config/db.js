import fs from 'node:fs/promises';
import path from 'node:path';
import pg from 'pg';
import { PGlite } from '@electric-sql/pglite';
import { env } from './env.js';

const { Pool } = pg;

let pool = null;
let pglite = null;

const usesPostgresPool =
  Boolean(env.databaseUrl) &&
  env.databaseUrl !== 'memory://' &&
  !env.databaseUrl.startsWith('pglite://');

async function getDb() {
  if (usesPostgresPool) {
    if (!pool) pool = new Pool({ connectionString: env.databaseUrl });
    return { type: 'pg', db: pool };
  }

  if (!pglite) {
    if (env.databaseUrl === 'memory://') {
      pglite = new PGlite('memory://');
    } else {
      await fs.mkdir(path.dirname(env.dbDataDir), { recursive: true });
      pglite = new PGlite(env.dbDataDir);
    }
    await pglite.waitReady;
  }

  return { type: 'pglite', db: pglite };
}

export async function query(text, params = []) {
  const { db } = await getDb();
  return db.query(text, params);
}

export async function execSqlFile(sqlText) {
  const { type, db } = await getDb();
  if (type === 'pglite') {
    await db.exec(sqlText);
  } else {
    await db.query(sqlText);
  }
}

export async function withTransaction(callback) {
  const { type, db } = await getDb();
  if (type === 'pglite') {
    return db.transaction((tx) => callback((text, params = []) => tx.query(text, params)));
  }

  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const result = await callback((text, params = []) => client.query(text, params));
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function closeDatabase() {
  if (pool) {
    await pool.end();
    pool = null;
  }
  if (pglite) {
    await pglite.close();
    pglite = null;
  }
}
