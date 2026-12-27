import { twinCities, type City } from '@hns/core';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, test } from 'vitest';
import { CityPicker } from './CityPicker.tsx';

const madison: City = { id: 'msn', name: 'Madison', timeZone: 'America/Chicago' };
const atlanta: City = { id: 'atl', name: 'Atlanta', timeZone: 'America/New_York' };

function Picker() {
  const [city, setCity] = useState(twinCities);
  return (
    <>
      <CityPicker cities={[twinCities, madison, atlanta]} city={city} onChange={setCity} />
      <a href="#next">Next</a>
    </>
  );
}

const button = () => screen.getByRole('button', { name: /^City: / });
const focused = () => document.activeElement?.textContent;

async function openWithKeyboard() {
  const user = userEvent.setup();
  render(<Picker />);
  await user.tab();
  expect(document.activeElement).toBe(button());
  await user.keyboard('{Enter}');
  return user;
}

test('opens on the chosen city and moves with the arrow, Home and End keys', async () => {
  const user = await openWithKeyboard();
  expect(button().getAttribute('aria-expanded')).toBe('true');
  expect(focused()).toBe('Twin Cities');
  await user.keyboard('{ArrowDown}');
  expect(focused()).toBe('Madison');
  await user.keyboard('{End}');
  expect(focused()).toBe('Atlanta');
  await user.keyboard('{ArrowDown}');
  expect(focused()).toBe('Twin Cities');
  await user.keyboard('{ArrowUp}');
  expect(focused()).toBe('Atlanta');
  await user.keyboard('{Home}');
  expect(focused()).toBe('Twin Cities');
});

test('choosing a city closes the list and returns to the button', async () => {
  const user = await openWithKeyboard();
  await user.keyboard('{ArrowDown}{Enter}');
  expect(screen.queryByRole('menu')).toBeNull();
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'City: Madison' }));
  await user.keyboard('{Enter}');
  expect(screen.getByRole('menuitemradio', { checked: true }).textContent).toBe('Madison');
});

test('Escape closes the list and keeps the city', async () => {
  const user = await openWithKeyboard();
  await user.keyboard('{ArrowDown}{Escape}');
  expect(screen.queryByRole('menu')).toBeNull();
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'City: Twin Cities' }));
});

test('keys still work when focus goes back to the button', async () => {
  const user = await openWithKeyboard();
  await user.tab({ shift: true });
  expect(document.activeElement).toBe(button());
  await user.keyboard('{ArrowUp}');
  expect(focused()).toBe('Atlanta');
  await user.tab({ shift: true });
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('menu')).toBeNull();
});

test('leaving the list closes it', async () => {
  const user = await openWithKeyboard();
  await user.click(screen.getByRole('link', { name: 'Next' }));
  expect(screen.queryByRole('menu')).toBeNull();
});
