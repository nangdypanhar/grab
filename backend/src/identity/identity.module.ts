import { Global, Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { APP_CONFIG, type AppConfig } from '../config/config.js';
import { SessionGuard } from './access.js';
import { AccountController } from './account.controller.js';
import { AuthProvider, LocalAuthProvider } from './auth-provider.js';
import { LocalCredential } from './local-credential.entity.js';
import { Mailer, mailerFor } from './mailer.js';
import { PasswordResetToken } from './password-reset-token.entity.js';
import { PasswordController } from './password.controller.js';
import { PortalService } from './portal.service.js';
import { SessionController } from './session.controller.js';
import { Session } from './session.entity.js';
import { SessionsService } from './sessions.service.js';
import { User } from './user.entity.js';

@Global()
@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      LocalCredential,
      Session,
      PasswordResetToken,
    ]),
    ThrottlerModule.forRootAsync({
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig) => ({
        throttlers: [{ ttl: 60_000, limit: config.rateLimit }],
        errorMessage: 'Too many attempts. Wait a minute, then try again',
      }),
    }),
  ],
  controllers: [SessionController, AccountController, PasswordController],
  providers: [
    PortalService,
    SessionsService,
    SessionGuard,
    { provide: AuthProvider, useClass: LocalAuthProvider },
    { provide: Mailer, inject: [APP_CONFIG], useFactory: mailerFor },
  ],
  exports: [
    PortalService,
    SessionsService,
    SessionGuard,
    AuthProvider,
    Mailer,
    ThrottlerModule,
  ],
})
export class IdentityModule {}
