import { useEffect, useState, type ReactNode } from 'react';
import styles from './Loading.module.css';

interface Props {
  children: ReactNode;
  rows?: number;
}

const slowAfterMs = 8000;
const rowWidths = [62, 48, 70, 55, 66, 44, 58];

export function Loading({ children, rows = 0 }: Props) {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), slowAfterMs);
    return () => clearTimeout(timer);
  }, []);

  return (
    <>
      <div className={styles.loading} role="status">
        <span className={styles.track} aria-hidden="true">
          <b />
          <b />
          <u />
        </span>
        {slow ? 'Still working. This is taking longer than usual.' : children}
      </div>
      {rows > 0 && (
        <div aria-hidden="true">
          {rowWidths.slice(0, rows).map((width) => (
            <div key={width} className={styles.row}>
              <div style={{ width: `${width}%` }} />
              <div />
              <div style={{ width: `${width / 2}%` }} />
            </div>
          ))}
        </div>
      )}
    </>
  );
}
