import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { directPackages, findProblems, isFromRegistry } from './new-packages.ts';

const now = new Date('2026-12-27T00:00:00Z');
const old = new Date('2020-01-01T00:00:00Z');

test('finds direct packages, by their real names', () => {
  const lockfile = `---
importers:

  .:
    packageManagerDependencies:
      pnpm:
        specifier: 12.31.0
        version: 12.31.0

---
importers:

  .:
    devDependencies:
      '@eslint/js':
        specifier: 'catalog:'
        version: 10.0.1(eslint@10.17.0)
      nickname:
        specifier: npm:real-name@^1.0.0
        version: real-name@1.2.3
      scoped-nickname:
        specifier: npm:@scope/real@^2.0.0
        version: '@scope/real@2.0.0(react@19.3.1)'

  apps/server:
    dependencies:
      '@hns/core':
        specifier: workspace:*
        version: link:../../packages/core
      from-git:
        specifier: github:someone/from-git
        version: https://codeload.github.com/someone/from-git/tar.gz/abc123

packages:

  indirect@1.0.0:
    resolution: {integrity: sha512-x}
`;
  expect(Object.fromEntries(directPackages(lockfile))).toEqual({
    pnpm: '12.31.0',
    '@eslint/js': '10.0.1',
    'real-name': '1.2.3',
    '@scope/real': '2.0.0',
    'from-git': 'https://codeload.github.com/someone/from-git/tar.gz/abc123',
  });
});

test('reads the real lockfile', () => {
  const lockfile = readFileSync(new URL('../pnpm-lock.yaml', import.meta.url), 'utf8');
  const packages = directPackages(lockfile);
  expect([...packages.keys()]).toEqual(expect.arrayContaining(['fastify', 'react', 'vitest']));
  expect([...packages.values()].every(isFromRegistry)).toBe(true);
});

test('fails if it cannot read the lockfile', () => {
  expect(() => directPackages('something: else')).toThrow('Found no packages');
});

test('accepts a package exactly at the limits', () => {
  const created = new Date('2026-09-28T00:00:00Z'); // 90 days before
  expect(findProblems({ weeklyDownloads: 50_000, created }, now)).toEqual([]);
});

test('blocks a package with too few downloads', () => {
  expect(findProblems({ weeklyDownloads: 49_999, created: old }, now)).toEqual([
    'has 49999 downloads a week, and the minimum is 50000',
  ]);
});

test('blocks a package that is too new', () => {
  const created = new Date('2026-09-29T00:00:00Z');
  expect(findProblems({ weeklyDownloads: 1_000_000, created }, now)).toEqual([
    'was first published 89 days ago, and the minimum is 90',
  ]);
});

test.each(['https://codeload.github.com/a/b/tar.gz/c', 'file:../thing.tgz'])(
  'knows %s is not from the registry',
  (version) => expect(isFromRegistry(version)).toBe(false),
);
