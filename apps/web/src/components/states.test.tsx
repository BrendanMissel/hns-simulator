import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, test, vi } from 'vitest';
import { Loading } from './Loading.tsx';
import { EmptyMessage, ErrorMessage } from './Message.tsx';

afterEach(() => {
  vi.useRealTimers();
});

test('loading says so when it takes long', () => {
  vi.useFakeTimers();
  render(<Loading rows={4}>Finding stations within reach</Loading>);
  const status = screen.getByRole('status');
  expect(status.textContent).toBe('Finding stations within reach');
  act(() => {
    vi.advanceTimersByTime(8000);
  });
  expect(status.textContent).toBe('Still working. This is taking longer than usual.');
});

test('an error is announced and can be retried with the keyboard', async () => {
  const user = userEvent.setup();
  const onClick = vi.fn();
  render(
    <ErrorMessage title="We can’t reach the server" action={{ label: 'Try again', onClick }}>
      Check your connection, then try again.
    </ErrorMessage>,
  );
  expect(screen.getByRole('alert').textContent).toContain('Check your connection');
  await user.tab();
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Try again' }));
  await user.keyboard('{Enter}');
  expect(onClick).toHaveBeenCalledOnce();
});

test('an empty message is not an alert, and its action is optional', () => {
  render(<EmptyMessage title="No stations within reach">Allow more time.</EmptyMessage>);
  expect(screen.getByRole('heading', { name: 'No stations within reach' })).toBeDefined();
  expect(screen.queryByRole('alert')).toBeNull();
  expect(screen.queryByRole('button')).toBeNull();
});
