import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InvitationController } from './invitation.controller.js';
import { CompanyInvitation } from './invitation.entity.js';
import { CompanyMembership } from './membership.entity.js';
import { PeopleController } from './people.controller.js';
import { PeopleService } from './people.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([CompanyMembership, CompanyInvitation])],
  controllers: [PeopleController, InvitationController],
  providers: [PeopleService],
})
export class MembershipsModule {}
