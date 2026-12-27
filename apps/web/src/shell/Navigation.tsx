import { NavLink } from 'react-router';
import { stops } from '../stops.ts';
import styles from './Navigation.module.css';

export function Navigation() {
  return (
    <nav className={styles.nav} aria-label="Pages">
      <ol>
        {stops.map(({ path, name }) => (
          <li key={path}>
            <NavLink to={path}>
              <i aria-hidden="true" />
              {name}
            </NavLink>
          </li>
        ))}
      </ol>
      <NavLink to="/about">
        <i aria-hidden="true">i</i>
        About
      </NavLink>
    </nav>
  );
}
