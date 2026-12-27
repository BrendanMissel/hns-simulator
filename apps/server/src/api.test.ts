import { createTestDatabase } from '@hns/db/testing';
import { expect, test } from 'vitest';
import { run } from './run.testing.ts';

const api = { HOST: '127.0.0.1', PORT: '0' };

test('refuses to start without a required setting, and names it', async () => {
  const { output, closed } = run('./api.ts', { HOST: '127.0.0.1' });
  expect(await closed).toEqual([1, null]);
  expect(output.stderr).toContain('PORT: missing');
  expect(output.stderr).toContain('DATABASE_URL: missing');
  expect(output.stderr).not.toContain('HOST');
});

test('stays up when the database goes away, and stops cleanly on SIGTERM', async () => {
  const database = await createTestDatabase();
  const { child, output, closed } = run('./api.ts', { ...api, DATABASE_URL: database.url });
  try {
    await expect.poll(() => output.stdout, { timeout: 4000 }).toContain('listening');
    const address = /http:\/\/127\.0\.0\.1:\d+/.exec(output.stdout)?.[0];
    const status = async (path: string) => (await fetch(`${address}${path}`)).status;
    expect(await status('/api/health')).toBe(200);
    expect(await status('/api/ready')).toBe(200);

    await database.drop();
    await expect.poll(() => output.stdout).toContain('lost a database connection');
    expect(await status('/api/ready')).toBe(503);
    expect(await status('/api/health')).toBe(200);

    child.kill('SIGTERM');
    expect(await closed).toEqual([0, null]);
    expect(output.stdout).toContain('"msg":"stopped"');
  } finally {
    child.kill('SIGKILL');
  }
});

test('starts while the database is down, but is not ready', async () => {
  const { child, output } = run('./api.ts', {
    ...api,
    DATABASE_URL: 'postgres://hns:hns@127.0.0.1:1/hns',
  });
  try {
    await expect.poll(() => output.stdout, { timeout: 4000 }).toContain('listening');
    const address = /http:\/\/127\.0\.0\.1:\d+/.exec(output.stdout)?.[0];
    expect((await fetch(`${address}/api/ready`)).status).toBe(503);
    expect((await fetch(`${address}/api/health`)).status).toBe(200);
  } finally {
    child.kill('SIGKILL');
  }
});
