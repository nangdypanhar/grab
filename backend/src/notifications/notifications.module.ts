import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotificationsController } from './notifications.controller.js';
import { NotificationsService } from './notifications.service.js';
import { NotificationRead } from './read.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([NotificationRead])],
  controllers: [NotificationsController],
  providers: [NotificationsService],
})
export class NotificationsModule {}
