import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, test, vi } from 'vitest';
import { PrimaryButton } from './PrimaryButton.tsx';
import { SegmentedControl } from './SegmentedControl.tsx';
import { Select } from './Select.tsx';
import { Slider } from './Slider.tsx';

const sizes = [
  { value: 'small', label: 'Small, 30 min' },
  { value: 'medium', label: 'Medium, 60' },
] as const;

type Size = (typeof sizes)[number]['value'];

function SizeControl() {
  const [size, setSize] = useState<Size>('medium');
  return <SegmentedControl label="Game size" options={sizes} value={size} onChange={setSize} />;
}

test('a segmented control is chosen with the keyboard', async () => {
  const user = userEvent.setup();
  render(<SizeControl />);
  const small = screen.getByRole('button', { name: 'Small, 30 min' });
  const medium = screen.getByRole('button', { name: 'Medium, 60' });
  expect(screen.getByRole('group', { name: 'Game size' })).toBeDefined();
  expect(medium.getAttribute('aria-pressed')).toBe('true');

  await user.tab();
  expect(document.activeElement).toBe(small);
  await user.keyboard(' ');
  expect(small.getAttribute('aria-pressed')).toBe('true');
  expect(medium.getAttribute('aria-pressed')).toBe('false');

  await user.tab();
  await user.keyboard('{Enter}');
  expect(medium.getAttribute('aria-pressed')).toBe('true');
});

test('a primary button is reached and pressed with the keyboard', async () => {
  const user = userEvent.setup();
  const onClick = vi.fn();
  render(<PrimaryButton onClick={onClick}>Play the hour</PrimaryButton>);
  await user.tab();
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Play the hour' }));
  await user.keyboard('{Enter}');
  expect(onClick).toHaveBeenCalledOnce();
});

test('a disabled primary button is skipped', async () => {
  const user = userEvent.setup();
  render(<PrimaryButton disabled>Play the hour</PrimaryButton>);
  await user.tab();
  expect(document.activeElement).toBe(document.body);
});

test('a select reports the chosen value', async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  render(<Select label="Sort by" options={sizes} value="medium" onChange={onChange} />);
  const select = screen.getByRole('combobox', { name: 'Sort by' });
  await user.tab();
  expect(document.activeElement).toBe(select);
  await user.selectOptions(select, 'Small, 30 min');
  expect(onChange).toHaveBeenCalledExactlyOnceWith('small');
});

test('a slider reports numbers and reads out its value in words', async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  render(
    <Slider
      label="If you leave in"
      value={0}
      valueText="right now"
      min={0}
      max={25}
      onChange={onChange}
    />,
  );
  const slider = screen.getByRole('slider', { name: 'If you leave in' });
  expect(slider.getAttribute('aria-valuetext')).toBe('right now');
  await user.tab();
  expect(document.activeElement).toBe(slider);
  fireEvent.change(slider, { target: { value: '5' } });
  expect(onChange).toHaveBeenCalledExactlyOnceWith(5);
});
