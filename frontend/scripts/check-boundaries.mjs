/* Checks who may import whom, through relative paths and through the @ alias:
   app      -> features (only their index.js), shared
   features -> their own files, shared
   shared   -> shared */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const IMPORT =
  /(?:\bfrom\s*|\bimport\s*\(?\s*|\bimport\.meta\.glob\s*\(\s*|@import\s+(?:url\()?\s*|new URL\(\s*)(['"`])([^'"`]+)\1/g;
const COMMENT = /\/\*[\s\S]*?\*\/|(?<=^|\s)\/\/.*$/gm;

function ownerOf(file) {
  const [layer, name] = file.split('/');
  if (layer === 'features') return { layer, feature: name };
  return { layer: layer === 'main.jsx' ? 'app' : layer };
}

/* files: { 'features/offers/api.js': source }, with paths inside src */
export function findViolations(files) {
  const violations = [];
  for (const [file, source] of Object.entries(files)) {
    const from = ownerOf(file);
    if (!['app', 'features', 'shared'].includes(from.layer)) {
      violations.push(`${file}: is outside app, features and shared`);
      continue;
    }
    for (const [, , wanted] of source.replace(COMMENT, '').matchAll(IMPORT)) {
      const inside = wanted.startsWith('@/')
        ? wanted.slice(2)
        : wanted.startsWith('.')
          ? path.posix.join(path.posix.dirname(file), wanted)
          : wanted.startsWith('/src/')
            ? wanted.slice(5)
            : null;
      if (inside === null) continue;
      const target = path.posix.normalize(inside);
      const to = ownerOf(target);
      const report = (why) =>
        violations.push(`${file}: imports ${wanted}, ${why}`);
      if (target.startsWith('..')) report('which is outside src');
      else if (from.layer === 'shared' && to.layer !== 'shared')
        report('but shared may only use shared');
      else if (from.layer === 'features' && to.layer === 'app')
        report('but features may not use app');
      else if (
        from.layer === 'features' &&
        to.layer === 'features' &&
        to.feature !== from.feature
      )
        report('but features may not use each other');
      else if (
        from.layer === 'app' &&
        to.layer === 'features' &&
        !/^features\/[^/]+(\/index(\.js)?)?$/.test(target)
      )
        report('but app may only use the index.js of a feature');
    }
  }
  return violations;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const src = fileURLToPath(new URL('../src', import.meta.url));
  const files = Object.fromEntries(
    fs
      .readdirSync(src, { recursive: true })
      .map((name) => name.replaceAll('\\', '/'))
      .filter((name) => /\.(jsx?|mjs|css)$/.test(name))
      .map((name) => [name, fs.readFileSync(path.join(src, name), 'utf8')]),
  );
  const violations = findViolations(files);
  if (violations.length) {
    console.error(
      `Import boundaries: ${violations.length} broken\n${violations.join('\n')}`,
    );
    process.exitCode = 1;
  } else
    console.log(
      `Import boundaries: ${Object.keys(files).length} files, all fine`,
    );
}
