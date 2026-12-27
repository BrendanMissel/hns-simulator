import { Link, useLocation } from 'react-router';
import { stops } from '../site-map.ts';
import styles from './NotFound.module.css';
import { Page } from './Page.tsx';

export function NotFound() {
  const { pathname } = useLocation();
  return (
    <Page
      title="There’s no page at this address"
      lead="Check the address for a typo, or pick a stop below."
    >
      <ol className={styles.line}>
        {stops.map(({ path, name, description }) => (
          <li key={path}>
            <Link to={path}>{name}</Link>
            <span>{description}</span>
          </li>
        ))}
        <li>
          <code>{pathname}</code>
          <span>No page here</span>
        </li>
      </ol>
    </Page>
  );
}
