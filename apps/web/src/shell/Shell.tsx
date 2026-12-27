import { useEffect, useRef } from 'react';
import { NavigationType, Outlet, useLocation, useNavigationType } from 'react-router';
import { Navigation } from './Navigation.tsx';
import styles from './Shell.module.css';

export function Shell() {
  const content = useRef<HTMLElement>(null);
  const { pathname } = useLocation();
  const navigationType = useNavigationType();
  const shownPath = useRef(pathname);

  useEffect(() => {
    if (shownPath.current === pathname) return;
    shownPath.current = pathname;
    if (navigationType === NavigationType.Replace) return;
    content.current?.focus();
    if (content.current) content.current.scrollTop = 0;
  }, [pathname, navigationType]);

  return (
    <div className={styles.shell}>
      <a
        className={styles.skip}
        href="#content"
        onClick={(event) => {
          event.preventDefault();
          content.current?.focus();
        }}
      >
        Skip to page content
      </a>
      <header className={styles.bar}>
        <Navigation />
      </header>
      <main className={styles.content} id="content" ref={content} tabIndex={-1}>
        <Outlet />
      </main>
    </div>
  );
}
