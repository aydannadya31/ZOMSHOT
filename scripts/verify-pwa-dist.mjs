import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve(process.cwd(), 'dist');
const manifestPath = path.join(distDir, 'manifest.webmanifest');
const swPath = path.join(distDir, 'sw.js');

if (!fs.existsSync(manifestPath)) {
  console.error('PWA verification failed: dist/manifest.webmanifest not found.');
  process.exit(1);
}

const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const expectedBase = (process.env.EXPECTED_PWA_BASE ?? process.env.VITE_DEPLOY_BASE ?? '').trim();

if (expectedBase) {
  const normalized = expectedBase.endsWith('/') ? expectedBase : `${expectedBase}/`;
  if (manifest.start_url !== normalized || manifest.scope !== normalized) {
    console.error(
      `PWA verification failed: expected start_url & scope "${normalized}", got start_url="${manifest.start_url}", scope="${manifest.scope}".`
    );
    process.exit(1);
  }
} else if (manifest.start_url === '/' || manifest.scope === '/') {
  console.error(
    `PWA verification failed: hardcoded root "/" breaks subpath deployments (got start_url="${manifest.start_url}", scope="${manifest.scope}").`
  );
  process.exit(1);
}

if (!fs.existsSync(swPath)) {
  console.error('PWA verification failed: dist/sw.js not found.');
  process.exit(1);
}

const swSource = fs.readFileSync(swPath, 'utf8');
const urlMatches = [...swSource.matchAll(/"?url"?:\s*"([^"]+)"/g)].map((m) => m[1]);
if (urlMatches.length === 0) {
  console.error('PWA verification failed: no precache entries parsed from dist/sw.js.');
  process.exit(1);
}
const heavyAssets = urlMatches.filter((u) => /\.(jpg|jpeg|jfif|webp)$/i.test(u) || u.includes('aistudio/'));

if (heavyAssets.length > 0) {
  console.error(
    `PWA verification failed: heavy/unwanted assets found in SW precache (${heavyAssets.length}): ${heavyAssets.slice(0, 5).join(', ')}`
  );
  process.exit(1);
}

let precacheBytes = 0;
for (const rel of urlMatches) {
  const cleanRel = rel.replace(/^\.?\//, '');
  const full = path.join(distDir, cleanRel);
  if (fs.existsSync(full) && fs.statSync(full).isFile()) {
    precacheBytes += fs.statSync(full).size;
  }
}

const precacheMiB = precacheBytes / (1024 * 1024);
if (precacheMiB > 6) {
  console.error(
    `PWA verification failed: SW precache payload too large (${precacheMiB.toFixed(2)} MiB across ${urlMatches.length} files).`
  );
  process.exit(1);
}

console.log(
  `PWA verification passed: start_url="${manifest.start_url}", scope="${manifest.scope}", precache=${urlMatches.length} files (${precacheMiB.toFixed(2)} MiB).`
);
