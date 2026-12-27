import { expect, test } from 'vitest';
import { makeId } from './index.ts';

test('prefixes an agency ID with its system', () => {
  expect(makeId('msp', '901')).toBe('msp:901');
});
