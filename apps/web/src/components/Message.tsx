import type { ReactNode } from 'react';
import styles from './Message.module.css';
import { PrimaryButton } from './PrimaryButton.tsx';

interface Props {
  title: string;
  children: ReactNode;
  action?: { label: string; onClick: () => void };
}

export function ErrorMessage(props: Props) {
  return (
    <div className={styles.message} role="alert">
      <Body {...props} />
    </div>
  );
}

export function EmptyMessage(props: Props) {
  return (
    <div className={styles.message}>
      <Body {...props} />
    </div>
  );
}

function Body({ title, children, action }: Props) {
  return (
    <>
      <h2>{title}</h2>
      <p>{children}</p>
      {action && <PrimaryButton onClick={action.onClick}>{action.label}</PrimaryButton>}
    </>
  );
}
