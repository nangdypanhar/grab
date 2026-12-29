import { asOwner } from './owner.js';
import { seed } from './seed-data.js';

const password = process.env.SEED_PASSWORD;
if (!password || password.length < 8) {
  console.error(
    'Set SEED_PASSWORD (at least 8 characters) in the shell or in .env. Development accounts only.',
  );
  process.exit(1);
}
if (process.env.NODE_ENV === 'production') {
  console.error('The seed is for development and tests.');
  process.exit(1);
}
const done = await asOwner((em) => seed(em, password));
console.log(done.length ? done.map((d) => `- ${d}`).join('\n') : '- no change');
