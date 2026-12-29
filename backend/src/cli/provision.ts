import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { provisionCompany } from '../companies/provision.js';
import { GRAB_CONFIG } from '../company-config/defaults.js';
import { asOwner } from './owner.js';

const { values } = parseArgs({
  options: {
    slug: { type: 'string' },
    name: { type: 'string' },
    prefix: { type: 'string' },
    'admin-email': { type: 'string' },
    'admin-name': { type: 'string' },
    config: { type: 'string' },
    'dry-run': { type: 'boolean', default: false },
  },
});
const { slug, name, prefix } = values;
const adminEmail = values['admin-email'];
const adminName = values['admin-name'];
if (!slug || !name || !prefix || !adminEmail || !adminName) {
  console.error(
    'Usage: npm run provision -- --slug acme --name "Acme" --prefix AC --admin-email a@acme.example --admin-name "A. Admin" [--config config.json] [--dry-run]',
  );
  process.exit(1);
}

const { done } = await asOwner(
  (em) =>
    provisionCompany(em, {
      slug,
      name,
      referencePrefix: prefix,
      admin: { email: adminEmail, name: adminName },
      config: values.config
        ? JSON.parse(readFileSync(values.config, 'utf8'))
        : GRAB_CONFIG,
    }),
  { rollback: values['dry-run'] },
);
console.log(values['dry-run'] ? 'Dry run, nothing kept:' : 'Done:');
console.log(done.length ? done.map((d) => `- ${d}`).join('\n') : '- no change');
console.log(
  `Add "host=${slug}" to PORTALS. A new administrator sets a password with "Forgot password".`,
);
