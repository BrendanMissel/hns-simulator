import type { ReactNode } from 'react';
import styles from './StationSign.module.css';

interface Props {
  title: string;
  children?: ReactNode;
}

export function StationSign({ title, children }: Props) {
  return (
    <div className={styles.sign}>
      <h1>{title}</h1>
      {children && <p>{children}</p>}
    </div>
  );
}
