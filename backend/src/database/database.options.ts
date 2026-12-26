import type { DataSourceOptions } from 'typeorm';

// Shared by the Nest app and the TypeORM CLI so both always use the same database.
export function databaseOptions() {
  return {
    type: 'postgres',
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 5433),
    username: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    synchronize: false,
  } satisfies DataSourceOptions;
}
