import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
import {
  directPackages,
  findProblems,
  isFromRegistry,
  packagesToCheck,
  type PackageFacts,
} from './new-packages.ts';

const exceptions: Record<string, string> = {};

const lockfile = 'pnpm-lock.yaml';

function git(...args: string[]): string {
  return execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).trim();
}

async function fetchJson(url: string): Promise<unknown> {
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
    if (response.ok) return response.json();
    if (response.status === 404) return undefined;
    const canRetry = response.status === 429 || response.status >= 500;
    if (!canRetry || attempt === 4) throw new Error(`${url} answered ${response.status}`);
    await sleep(attempt * 2_000);
  }
}

async function lookUp(name: string): Promise<PackageFacts> {
  const [info, downloads] = (await Promise.all([
    fetchJson(`https://registry.npmjs.org/${name.replace('/', '%2f')}`),
    fetchJson(`https://api.npmjs.org/downloads/point/last-week/${name}`),
  ])) as [{ time: { created: string } } | undefined, { downloads: number } | undefined];
  if (!info) throw new Error(`${name} is not on npm`);
  return { weeklyDownloads: downloads?.downloads ?? 0, created: new Date(info.time.created) };
}

const base = git('merge-base', process.argv[2] ?? 'origin/main', 'HEAD');
const before = directPackages(git('show', `${base}:${lockfile}`));
const after = directPackages(readFileSync(lockfile, 'utf8'));
const added = packagesToCheck(before, after);

if (added.length === 0) console.log('No new packages.');

for (const [name, version] of added) {
  const label = `${name}@${version}`;
  const reason = exceptions[label];
  if (reason) {
    console.log(`allowed  ${label}: ${reason}`);
    continue;
  }
  const problems = isFromRegistry(version)
    ? findProblems(await lookUp(name), new Date())
    : ['does not come from the npm registry'];
  if (problems.length === 0) {
    console.log(`ok       ${label}`);
  } else {
    process.exitCode = 1;
    console.error(`blocked  ${label}: ${problems.join('; ')}`);
  }
}
if (process.exitCode) {
  console.error('\nSee "Adding a package" in the README for what to do.');
}
