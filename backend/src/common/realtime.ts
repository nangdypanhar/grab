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

  /**
   * Tells open pages to read the case again. The channel is public, so it never says what
   * happened: a note or an assignment is not for the organizer to know about.
   */
  async changed(proposalId: string) {
    if (!this.client) return;
    const channel = this.client.channel(`proposal:${proposalId}`);
    try {
      const sent = await channel.httpSend('event', {});
      if (!sent.success) throw new Error(sent.error);
    } catch (error) {
      this.logger.warn(
        `Broadcast failed for ${proposalId}: ${(error as Error).message}`,
      );
    } finally {
      await this.client.removeChannel(channel);
    }
  }
}
