import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { run } from './run.testing.ts';

test('refuses to start without a required setting, and names it', async () => {
  const { output, closed } = run('./worker.ts', {});
  expect(await closed).toEqual([1, null]);
  expect(output.stderr).toContain('DATABASE_URL: missing');
});

test('stays up with a heartbeat, and stops cleanly on SIGTERM', async () => {
  const folder = await mkdtemp(join(tmpdir(), 'hns-worker-'));
  const { child, output, closed } = run('./worker.ts', {
    TMPDIR: folder,
    DATABASE_URL: 'postgres://hns:hns@127.0.0.1:1/hns',
  });
  try {
    await expect.poll(() => output.stdout, { timeout: 4000 }).toContain('worker has no jobs yet');
    const beat = await readFile(join(folder, 'worker-heartbeat'), 'utf8');
    expect(Date.now() - Date.parse(beat)).toBeLessThan(10_000);
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(child.exitCode).toBeNull();

    child.kill('SIGTERM');
    expect(await closed).toEqual([0, null]);
    expect(output.stdout).toContain('stopping');
  } finally {
    child.kill('SIGKILL');
    await rm(folder, { recursive: true });
  }
});
