import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const serverRoot = path.resolve(__dirname, '..', '..');

dotenv.config({ path: path.join(serverRoot, '.env') });

export const env = {
  port: Number(process.env.PORT) || 5000,
  databaseUrl: process.env.DATABASE_URL?.trim() || '',
  dbDataDir: process.env.DB_DATA_DIR?.trim() || path.join(serverRoot, 'data', 'pgdata'),
  jwtSecret: process.env.JWT_SECRET?.trim() || 'dev-only-change-in-production-secret-key',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN?.trim() || '7d',
  clientOrigin: process.env.CLIENT_ORIGIN?.trim() || 'http://localhost:5173',
};
