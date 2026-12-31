import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { Request } from 'express';
import { hostOf } from '../common/http.js';
import { APP_CONFIG, type AppConfig } from '../config/config.js';
import { Db } from '../database/db.js';

export interface Portal {
  id: string;
  name: string;
  referencePrefix: string;
}

/** The workspace of a request follows from the address it was sent to, never from its content. */
/* Every request asks for its portal, and a company hardly ever changes */
const KEEP_MS = 60_000;

@Injectable()
export class PortalService {
  private readonly kept = new Map<string, { portal: Portal; until: number }>();

  constructor(
    private readonly db: Db,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  async of(request: Request): Promise<Portal> {
    const slug = this.config.portals.get(hostOf(request));
    const kept = slug && this.kept.get(slug);
    if (kept && kept.until > Date.now()) return kept.portal;
    const [row] = slug
      ? await this.db.anonymous((em) =>
          em.query('SELECT * FROM app_private.portal($1)', [slug]),
        )
      : [];
    if (!row) throw new NotFoundException('This address is not a portal');
    const portal = {
      id: row.id,
      name: row.name,
      referencePrefix: row.reference_prefix,
    };
    this.kept.set(slug!, { portal, until: Date.now() + KEEP_MS });
    return portal;
  }
}
