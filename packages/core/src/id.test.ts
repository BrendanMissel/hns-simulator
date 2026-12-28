import { expect, test } from 'vitest';
import { makeId, splitId } from './index.ts';

test('prefixes an agency ID with its system', () => {
  expect(makeId('msp', '901')).toBe('msp:901');
});

test.each([
  ['', '901'],
  ['msp', ''],
  ['msp:x', '901'],
])('refuses to make an ID from "%s" and "%s"', (systemId, agencyId) => {
  expect(() => makeId(systemId, agencyId)).toThrow('Cannot make an ID');
});

test.each(['901', 'station:north:2'])('splits an ID back into its parts: %s', (agencyId) => {
  expect(splitId(makeId('msp', agencyId))).toEqual({ systemId: 'msp', agencyId });
});

test.each(['', '901', ':901', 'msp:'])('refuses to split "%s"', (id) => {
  expect(() => splitId(id)).toThrow('is not a prefixed ID');
});
