import { twinCities } from '@hns/core';
import { beforeEach, expect, test, vi } from 'vitest';
import { clock, clockWithoutPeriod } from './clock.ts';

const at = (iso: string) => Date.parse(iso) / 1000;

beforeEach(() => {
  vi.stubEnv('TZ', 'Asia/Tokyo');
  expect(new Date(0).getHours()).toBe(9);
});

test.each([
  ['2026-12-26T19:13:59Z', '1:13 pm'],
  ['2026-12-26T18:00:00Z', '12:00 pm'],
  ['2026-12-27T06:05:00Z', '12:05 am'],
  ['2026-03-08T07:59:00Z', '1:59 am'],
  ['2026-03-08T08:00:00Z', '3:00 am'],
  ['2026-11-01T06:30:00Z', '1:30 am'],
  ['2026-11-01T07:30:00Z', '1:30 am'],
])('shows %s as %s in the Twin Cities on a phone set to Tokyo', (iso, shown) => {
  expect(clock(at(iso), twinCities.timeZone)).toBe(shown);
});

test('can leave out am and pm', () => {
  expect(clockWithoutPeriod(at('2026-12-26T19:13:00Z'), twinCities.timeZone)).toBe('1:13');
});
