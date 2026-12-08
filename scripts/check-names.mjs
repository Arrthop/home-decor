// Fails the build if any third-party brand name reaches the published site.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
// The list is encoded so the names themselves never appear in the source.
const banned = new RegExp(`\\b(${Buffer.from('cGVkcmF8Y292ZXJpbmdzKFwuZXUpP3x2b29keXxjdXJk', 'base64').toString()})\\b`, 'i');
const hits = [];
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (banned.test(name)) hits.push(`${p} (file name)`);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(html|xml|txt|json|js|css|svg|webmanifest)$/.test(name)) {
      const m = readFileSync(p, 'utf8').match(banned);
      if (m) hits.push(`${p}: "${m[0]}"`);
    }
  }
};
walk('dist');
if (hits.length) { console.error('Brand-name check failed:\n' + hits.join('\n')); process.exit(1); }
console.log('Brand-name check passed: no third-party names in dist.');
