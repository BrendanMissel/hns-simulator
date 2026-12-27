import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { RouteBadge, WalkBadge, type BadgeRoute } from './RouteBadge.tsx';

const ink = 'rgb(27, 42, 73)';
const white = 'rgb(255, 255, 255)';

test.each<[string, BadgeRoute['color'], string]>([
  ['Blue', '#00539F', white],
  ['Green', '#008144', white],
  ['Red', '#E71324', white],
  ['Gold', '#FFDF52', ink],
  ['Orange', '#F68B1F', ink],
])('uses readable text on the %s line', (name, color, text) => {
  render(<RouteBadge route={{ name, mode: 'rail', ...(color && { color }) }} />);
  expect(getComputedStyle(screen.getByText(name)).color).toBe(text);
});

test('leaves out the word Line', () => {
  render(<RouteBadge route={{ name: 'B Line', mode: 'rapidBus' }} />);
  expect(screen.getByText('B')).toBeDefined();
});

test('gives buses a different shape from METRO', () => {
  render(
    <>
      <RouteBadge route={{ name: 'B', mode: 'rapidBus' }} />
      <RouteBadge route={{ name: '21', mode: 'bus' }} />
    </>,
  );
  expect(screen.getByText('21').className).not.toBe(screen.getByText('B').className);
});

test('shows a name with markup as plain text', () => {
  render(<RouteBadge route={{ name: '<b>21</b>', mode: 'bus' }} />);
  expect(screen.getByText('<b>21</b>')).toBeDefined();
});

test('labels a walk', () => {
  render(<WalkBadge />);
  expect(screen.getByText('Walk')).toBeDefined();
});
