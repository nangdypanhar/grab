import { Injectable, Logger } from '@nestjs/common';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

@Injectable()
export class RealtimeService {
  private client: SupabaseClient | null = null;
  private readonly logger = new Logger(RealtimeService.name);

  constructor() {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_KEY;
    if (url && key) {
      this.client = createClient(url, key);
      this.logger.log('Supabase Realtime connected');
    } else {
      this.logger.warn(
        'SUPABASE_URL or SUPABASE_SERVICE_KEY missing — Realtime disabled',
      );
    }
  }

  async broadcast(proposalId: string, event: string, payload: unknown) {
    if (!this.client) return;
    try {
      await this.client.channel(`proposal:${proposalId}`).send({
        type: 'broadcast',
        event,
        payload,
      });
    } catch (error) {
      this.logger.warn(`Broadcast failed for ${proposalId}: ${error}`);
    }
  }
}
