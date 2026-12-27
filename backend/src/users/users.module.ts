import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LocalCredential } from './local-credential.entity.js';
import { User } from './user.entity.js';
import { UsersService } from './users.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([User, LocalCredential])],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
