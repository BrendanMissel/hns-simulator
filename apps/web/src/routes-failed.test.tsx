import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { expect, test, vi } from 'vitest';
import { routes } from './routes.tsx';

vi.mock('./pages/ReachMap.tsx', () => {
  throw new Error('Failed to fetch dynamically imported module');
});

test('a page whose code does not load offers a reload and keeps the navigation', async () => {
  const user = userEvent.setup();
  const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
  render(
    <RouterProvider router={createMemoryRouter(routes, { initialEntries: ['/reach-map'] })} />,
  );

  expect((await screen.findByRole('alert')).textContent).toContain('Reach map didn’t load');
  expect(screen.getByRole('button', { name: 'Reload' })).toBeDefined();
  expect(document.title).toBe('Reach map · Transit Hideout Helper');

  await user.click(screen.getByRole('link', { name: 'About' }));
  expect(await screen.findByRole('heading', { level: 1, name: 'About' })).toBeDefined();
  logged.mockRestore();
});
