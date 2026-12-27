import { expect, test } from 'vitest';
import { msp } from './index.ts';

test('uses IDs prefixed by @hns/core', () => {
  expect(msp.blueLineId).toBe('msp:901');
});
