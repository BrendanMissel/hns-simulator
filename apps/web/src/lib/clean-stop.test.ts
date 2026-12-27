import { expect, test } from 'vitest';
import { cleanStop } from './clean-stop.ts';

test.each([
  ['Target Field Station Platform 1', 'Target Field'],
  ['Mall of America Gate C', 'Mall of America'],
  ['Stadium Village Station', 'Stadium Village'],
  ['Hennepin & Gateway Station', 'Hennepin & Gateway'],
  ['Station 73', 'Station 73'],
  ['France & 50th St', 'France & 50th St'],
])('shortens %s to %s', (name, short) => {
  expect(cleanStop(name)).toBe(short);
});
