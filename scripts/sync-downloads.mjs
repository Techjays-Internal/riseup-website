// Copies the release zips from bootcamp-submit's dist/ into public/downloads/ under stable
// names, so the site's download links never change between releases, and writes the
// manifest the download section reads (version, sizes, checksums).
//
//   npm run downloads             # reads ../dist
//   node scripts/sync-downloads.mjs <dist dir>

import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = resolve(root, process.argv[2] || '../dist');
const out = join(root, 'public', 'downloads');
const PLATFORMS = ['macos', 'windows-x64', 'linux-x64', 'linux-arm64'];
const NAME = /^bootcamp-submit-(\d+\.\d+\.\d+(?:[-+][\w.]+)?)-(macos|windows-x64|linux-x64|linux-arm64)\.zip$/;

if (!existsSync(dist)) {
  console.error(`No release folder at ${dist}. Run "make dist" in bootcamp-submit first.`);
  process.exit(1);
}

const found = readdirSync(dist).map((f) => [f, NAME.exec(f)]).filter(([, m]) => m);
const versions = [...new Set(found.map(([, m]) => m[1]))];
if (versions.length !== 1) {
  console.error(versions.length ? `dist has zips for more than one version (${versions.join(', ')}). Keep only the release you want to publish.` : `No bootcamp-submit-<version>-<platform>.zip files in ${dist}.`);
  process.exit(1);
}
const version = versions[0];
const missing = PLATFORMS.filter((p) => !found.some(([, m]) => m[2] === p));
if (missing.length) {
  console.error(`dist is missing the ${missing.join(', ')} zip(s) for ${version}.`);
  process.exit(1);
}

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const files = {};
const sums = [];
for (const p of PLATFORMS) {
  const [src] = found.find(([, m]) => m[2] === p);
  const name = `bootcamp-submit-${p}.zip`;
  copyFileSync(join(dist, src), join(out, name));
  const sha256 = createHash('sha256').update(readFileSync(join(out, name))).digest('hex');
  files[p.replace('-', '_').replace('windows_x64', 'windows')] = { file: name, bytes: statSync(join(out, name)).size, sha256 };
  sums.push(`${sha256}  ${name}`);
}
writeFileSync(join(out, 'SHA256SUMS.txt'), sums.join('\n') + '\n');
writeFileSync(join(out, 'manifest.json'), JSON.stringify({ version, files }, null, 2) + '\n');
console.log(`Published bootcamp-submit ${version} to public/downloads/:`);
for (const [k, f] of Object.entries(files)) console.log(`  ${k.padEnd(12)} ${f.file}  ${(f.bytes / 1e6).toFixed(1)} MB`);
