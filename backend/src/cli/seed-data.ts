import type { EntityManager } from 'typeorm';
import {
  ensureAccount,
  ensureMember,
  provisionCompany,
} from '../companies/provision.js';
import { GRAB_CONFIG, RIVERLIGHT_CONFIG } from '../company-config/defaults.js';

/* Fixture accounts. All addresses are reserved example domains */
export const COMPANIES = [
  {
    slug: 'grab',
    name: 'Grab',
    referencePrefix: 'GP',
    config: GRAB_CONFIG,
    admin: { email: 'dara.k@example.com', name: 'Dara K.' },
    reviewer: { email: 'maly.s@example.com', name: 'Maly S.' },
  },
  {
    slug: 'riverlight',
    name: 'Riverlight Events',
    referencePrefix: 'RL',
    config: RIVERLIGHT_CONFIG,
    admin: { email: 'nita@riverlight.example', name: 'Nita R.' },
    reviewer: { email: 'oudom@riverlight.example', name: 'Oudom T.' },
  },
];
export const ORGANIZERS = [
  {
    email: 'sari.vong@example.com',
    name: 'Sari Vong',
    org: 'SE Asia Events Co.',
    phone: '+855 12 000 100',
  },
  {
    email: 'hello@golden-rice-events.example',
    name: 'Sophea M.',
    org: 'Golden Rice Events',
    phone: '+855 12 000 307',
  },
];

export async function seed(em: EntityManager, password: string) {
  const done: string[] = [];
  for (const { admin, reviewer, ...company } of COMPANIES) {
    const result = await provisionCompany(em, {
      ...company,
      admin: { ...admin, password },
    });
    done.push(...result.done.map((step) => `${company.slug}: ${step}`));
    const account = await ensureAccount(em, { ...reviewer, password });
    if (await ensureMember(em, result.companyId, account.id, 'reviewer'))
      done.push(`${company.slug}: add reviewer ${reviewer.email}`);
  }
  for (const organizer of ORGANIZERS)
    if ((await ensureAccount(em, { ...organizer, password })).created)
      done.push(`add organizer ${organizer.email}`);
  return done;
}
