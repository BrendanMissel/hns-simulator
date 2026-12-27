import { twinCities } from '@hns/core';
import { render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { JourneySteps, type JourneyStep } from './JourneySteps.tsx';

const noon = Date.parse('2026-12-26T18:00:00Z') / 1000;
const green = { name: 'Green Line', mode: 'rail', color: '#008144' } as const;

function show(...steps: JourneyStep[]) {
  render(<JourneySteps steps={steps} timeZone={twinCities.timeZone} />);
  return screen.queryAllByRole('listitem').map((item) => item.textContent);
}

test('shows each step in city time on a device in another time zone', () => {
  vi.stubEnv('TZ', 'Asia/Tokyo');
  expect(new Date(0).getHours()).toBe(9);
  expect(
    show(
      { route: 'walk', to: 'Target Field Station Platform 2', depart: noon, arrive: noon + 240 },
      { route: green, to: 'Stadium Village Station', depart: noon + 300, arrive: noon + 1200 },
    ),
  ).toEqual([
    '12:00WalkWalk to Target Field4 min, arrive 12:04 pm',
    '12:05GreenRide to Stadium Village15 min, arrive 12:20 pm',
  ]);
});

test('leaves out walks of 45 seconds or less, but keeps short rides', () => {
  expect(
    show(
      { route: 'walk', to: 'A', depart: noon, arrive: noon + 45 },
      { route: 'walk', to: 'B', depart: noon + 60, arrive: noon + 106 },
      { route: green, to: 'C', depart: noon + 120, arrive: noon + 140 },
    ),
  ).toEqual([
    '12:01WalkWalk to B1 min, arrive 12:01 pm',
    '12:02GreenRide to C1 min, arrive 12:02 pm',
  ]);
});

test('shows a stop name with markup as plain text', () => {
  show({ route: green, to: '<img src=x>', depart: noon, arrive: noon + 60 });
  expect(screen.getByText('<img src=x>')).toBeDefined();
});
