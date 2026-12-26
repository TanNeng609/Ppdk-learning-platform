import path from 'node:path';

/**
 * Loads the repo-root .env into process.env. Import this first in index.ts.
 * Variables that are already set (Docker, CI) win over the file.
 */
try {
  process.loadEnvFile(path.resolve(__dirname, '../../../../.env'));
} catch (err) {
  // No .env file is fine: Docker and CI pass variables in directly.
  if ((err as NodeJS.ErrnoException).code !== 'ENOENT') throw err;
}
