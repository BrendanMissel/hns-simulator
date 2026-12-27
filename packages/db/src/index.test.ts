import { expect, test } from 'vitest';
import { packageName } from './index.ts';

test('can be imported', () => {
  expect(packageName).toBe('@hns/db');
});
