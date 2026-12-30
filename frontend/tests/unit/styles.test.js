import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const src = fileURLToPath(new URL('../../src', import.meta.url));
/* Our CSS is stronger than Tailwind, so a rule for one of these would change every shadcn/ui part that uses it */
const TAILWIND =
  /(?<![\w-])\.(grid|flex|block|inline|hidden|relative|absolute|fixed|sticky|static|border|rounded|shadow|transition|truncate|underline|container|sr-only)(?![\w-])/;

test('no class of ours has the name of a Tailwind class', () => {
  const found = fs
    .readdirSync(src, { recursive: true })
    .filter((name) => name.endsWith('.css'))
    .flatMap((name) =>
      fs
        .readFileSync(path.join(src, name), 'utf8')
        .replace(/\/\*[\s\S]*?\*\/|url\([^)]*\)/g, '')
        .split('\n')
        .filter((line) => TAILWIND.test(line))
        .map((line) => `${name}: ${line.trim()}`),
    );
  assert.deepEqual(found, []);
});
