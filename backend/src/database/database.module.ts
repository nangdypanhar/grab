import { Global, Module } from '@nestjs/common';
import { APP_CONFIG, appConfig } from '../config/config.js';
import { Db } from './db.js';

@Global()
@Module({
  providers: [Db, { provide: APP_CONFIG, useFactory: () => appConfig() }],
  exports: [Db, APP_CONFIG],
})
export class DatabaseModule {}
