import { expect, test } from 'vitest';
import { buildApp } from './app.ts';

test('answers 404 for an unknown route', async () => {
  const app = buildApp();
  const response = await app.inject('/api/nothing-here');
  expect(response.statusCode).toBe(404);
  await app.close();
});
