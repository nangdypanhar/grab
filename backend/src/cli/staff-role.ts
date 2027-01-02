import { parseArgs } from 'node:util';
import { setStaffRole } from '../companies/provision.js';
import { asOwner } from './owner.js';

const { values } = parseArgs({
  options: {
    company: { type: 'string' },
    email: { type: 'string' },
    role: { type: 'string' },
  },
});
const { company, email, role } = values;
if (!company || !email || (role !== 'admin' && role !== 'reviewer')) {
  console.error(
    'Usage: npm run staff:role -- --company grab --email maly.s@example.com --role admin|reviewer',
  );
  process.exit(1);
}
await asOwner((em) => setStaffRole(em, company, email, role));
console.log('Role changed. It applies on the next request.');
