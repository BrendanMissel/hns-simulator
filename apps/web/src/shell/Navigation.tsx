import type { ReactNode } from 'react';
import { Link, useMatch } from 'react-router';
import { about, stops } from '../site-map.ts';
import styles from './Navigation.module.css';

export function Navigation() {
  return (
    <nav className={styles.nav} aria-label="Pages">
      <ol>
        {stops.map(({ path, name }) => (
          <li key={path}>
            <PageLink to={path}>
              <i aria-hidden="true" />
              {name}
            </PageLink>
          </li>
        ))}
      </ol>
      <PageLink to={about.path}>
        <i aria-hidden="true">i</i>
        {about.name}
      </PageLink>
    </nav>
  );
}

function PageLink({ to, children }: { to: string; children: ReactNode }) {
  const isCurrent = useMatch(to) !== null;
  return (
    <Link to={to} aria-current={isCurrent ? 'page' : undefined}>
      {children}
    </Link>
  );
}
