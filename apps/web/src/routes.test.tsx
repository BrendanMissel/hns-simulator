import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { expect, test } from 'vitest';
import { routes } from './routes.tsx';

function open(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

const link = (name: string) => screen.getByRole('link', { name });

test.each([
  ['/reach-map', 'Reach map'],
  ['/reach-map/', 'Reach map'],
  ['/on-the-go', 'On the go'],
  ['/about', 'About'],
])('%s opens directly', async (path, name) => {
  open(path);
  expect(await screen.findByRole('heading', { level: 1, name })).toBeDefined();
  expect(link(name).getAttribute('aria-current')).toBe('page');
  expect(document.title).toBe(`${name} · Transit Hideout Helper`);
});

test('the bare address opens the reach map without moving focus', async () => {
  const router = open('/');
  await screen.findByRole('heading', { level: 1, name: 'Reach map' });
  expect(router.state.location.pathname).toBe('/reach-map');
  expect(document.activeElement).toBe(document.body);
});

test('an unknown address shows itself and the way back', async () => {
  const user = userEvent.setup();
  open('/reach-mapp');
  expect(
    screen.getByRole('heading', { level: 1, name: 'There’s no page at this address' }),
  ).toBeDefined();
  expect(screen.getByText('/reach-mapp')).toBeDefined();
  expect(document.title).toBe('Page not found · Transit Hideout Helper');
  expect(document.querySelector('[aria-current]')).toBeNull();

  await user.click(screen.getAllByRole('link', { name: 'On the go' }).at(-1)!);
  expect(await screen.findByRole('heading', { level: 1, name: 'On the go' })).toBeDefined();
});

test('an unknown address below a page does not mark that page as current', () => {
  open('/reach-map/foo');
  expect(screen.getByText('/reach-map/foo')).toBeDefined();
  expect(document.querySelector('[aria-current]')).toBeNull();
});

test('pages change with the keyboard, and focus moves to the new page', async () => {
  const user = userEvent.setup();
  open('/reach-map');
  await screen.findByRole('heading', { level: 1, name: 'Reach map' });

  await user.tab();
  expect(document.activeElement).toBe(link('Skip to page content'));
  await user.tab();
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'City: Twin Cities' }));
  await user.tab();
  expect(document.activeElement).toBe(link('Reach map'));
  await user.tab();
  expect(document.activeElement).toBe(link('On the go'));
  await user.keyboard('{Enter}');

  await screen.findByRole('heading', { level: 1, name: 'On the go' });
  await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('main')));
});

test('the skip link moves focus past the navigation', async () => {
  const user = userEvent.setup();
  open('/about');
  await user.tab();
  await user.keyboard('{Enter}');
  expect(document.activeElement).toBe(screen.getByRole('main'));
});
