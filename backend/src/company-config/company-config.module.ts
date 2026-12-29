import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CompanyConfigVersion } from './config-version.entity.js';
import { ConfigController } from './config.controller.js';
import { ConfigService } from './config.service.js';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([CompanyConfigVersion])],
  controllers: [ConfigController],
  providers: [ConfigService],
  exports: [ConfigService],
})
export class CompanyConfigModule {}
