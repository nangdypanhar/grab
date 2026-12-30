import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { createObserveModule } from '@nestjs/observe';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { RealtimeModule } from './common/realtime.module.js';
import { CompaniesModule } from './companies/companies.module.js';
import { CompanyConfigModule } from './company-config/company-config.module.js';
import { DatabaseModule } from './database/database.module.js';
import { databaseOptions } from './database/database.options.js';
import { DocumentsModule } from './documents/documents.module.js';
import { EvaluationModule } from './evaluation/evaluation.module.js';
import { IdentityModule } from './identity/identity.module.js';
import { MembershipsModule } from './memberships/memberships.module.js';
import { NotificationsModule } from './notifications/notifications.module.js';
import { OffersModule } from './offers/offers.module.js';
import { ProposalEvaluationsModule } from './proposal-evaluations/proposal-evaluations.module.js';
import { ProposalsModule } from './proposals/proposals.module.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      // The restricted login of the API where one is set up, else the migration connection
      useFactory: () => ({
        ...databaseOptions(process.env.DATABASE_RUNTIME_URL || undefined),
        autoLoadEntities: true,
      }),
    }),
    RealtimeModule,
    DatabaseModule,
    IdentityModule,
    CompaniesModule,
    MembershipsModule,
    CompanyConfigModule,
    DocumentsModule,
    ProposalsModule,
    NotificationsModule,
    OffersModule,
    EvaluationModule,
    // Distributed tracing, auto-correlated logs, request/job metrics, error
    // telemetry, alarms, and more — out of the box. Sign up at https://observe.nestjs.com,
    // then run `npx @nestjs/observe link` to write your key pair into .env.
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'backend',
    }),
    ProposalEvaluationsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
