import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { DataSource } from 'typeorm';
import { databaseOptions } from './database.options.js';

// Used only by the TypeORM CLI (npm run migration:*), which runs outside Nest.
if (existsSync('.env')) process.loadEnvFile('.env');

export default new DataSource({
  ...databaseOptions(),
  entities: [join(import.meta.dirname, '../**/*.entity.js')],
  migrations: [join(import.meta.dirname, 'migrations/*.js')],
});
