import fs from 'node:fs/promises';
import path from 'node:path';
import pg from 'pg';
import { PGlite } from '@electric-sql/pglite';
import { env } from './env.js';

const { Pool } = pg;

let pool = null;
let pglite = null;

function isUsingExternalPostgres() {
  return Boolean(env.databaseUrl) && env.databaseUrl !== 'memory://' && !env.databaseUrl.startsWith('pglite://');
}

export async function getDbClient() {
  if (isUsingExternalPostgres()) {
    if (!pool) {
      pool = new Pool({ connectionString: env.databaseUrl });
    }
    return { kind: 'pg', client: pool };
  }

  if (!pglite) {
    if (env.databaseUrl === 'memory://') {
      pglite = new PGlite('memory://');
    } else {
      const targetDir = env.databaseUrl.startsWith('pglite://')
        ? env.databaseUrl.replace('pglite://', '')
        : env.dbDataDir;
      await fs.mkdir(path.dirname(targetDir), { recursive: true });
      pglite = new PGlite(targetDir);
    }
    await pglite.waitReady;
  }

  return { kind: 'pglite', client: pglite };
}

export async function query(text, params = []) {
  const { client } = await getDbClient();
  return client.query(text, params);
}

export async function execSqlFile(sqlText) {
  const { kind, client } = await getDbClient();
  if (kind === 'pglite') {
    await client.exec(sqlText);
  } else {
    await client.query(sqlText);
  }
}

export async function withTransaction(callback) {
  const { kind, client } = await getDbClient();

  if (kind === 'pglite') {
    return client.transaction((tx) => callback((text, params = []) => tx.query(text, params)));
  }

  const conn = await client.connect();
  try {
    await conn.query('BEGIN');
    const result = await callback((text, params = []) => conn.query(text, params));
    await conn.query('COMMIT');
    return result;
  } catch (err) {
    await conn.query('ROLLBACK');
    throw err;
  } finally {
    conn.release();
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
