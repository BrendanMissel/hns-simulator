import type { ReactNode } from 'react';
import styles from './StationSign.module.css';

interface Props {
  title: string;
  large?: boolean;
  children?: ReactNode;
}

export function StationSign({ title, large = false, children }: Props) {
  return (
    <div className={large ? `${styles.sign} ${styles.large}` : styles.sign}>
      <h1>{title}</h1>
      {children && <p>{children}</p>}
    </div>
  );
}
