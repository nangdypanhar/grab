import { Global, Module } from '@nestjs/common';
import { RealtimeService } from './realtime.js';

@Global()
@Module({
  providers: [RealtimeService],
  exports: [RealtimeService],
})
export class RealtimeModule {}
