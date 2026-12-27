import type { ReactNode } from 'react';
import { StationSign } from '../components/StationSign.tsx';
import styles from './Page.module.css';

interface Props {
  title: string;
  lead: string;
  children: ReactNode;
}

export function Page({ title, lead, children }: Props) {
  return (
    <div className={styles.page}>
      <StationSign title={title} large>
        {lead}
      </StationSign>
      {children}
    </div>
  );
}
