import { createEmptyDatabase } from '@hns/db/testing';
import { expect, test } from 'vitest';
import { run } from './run.testing.ts';

test('migrates an empty database, and can run again', async () => {
  const database = await createEmptyDatabase();
  try {
    for (let time = 1; time <= 2; time++) {
      const { output, closed } = run('./migrate.ts', { DATABASE_URL: database.url });
      expect(await closed).toEqual([0, null]);
      expect(output.stdout).toContain('database is up to date');
    }
  } finally {
    await database.drop();
  }
});

test('fails and says why when the database is down', async () => {
  const { output, closed } = run('./migrate.ts', {
    DATABASE_URL: 'postgres://hns:hunter2@127.0.0.1:1/hns',
  });
  expect(await closed).toEqual([1, null]);
  expect(output.stdout).toContain('ECONNREFUSED');
  expect(output.stdout + output.stderr).not.toContain('hunter2');
});
