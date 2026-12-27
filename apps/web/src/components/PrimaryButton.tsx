import type { ComponentProps } from 'react';
import styles from './PrimaryButton.module.css';

type Props = Omit<ComponentProps<'button'>, 'className'>;

export function PrimaryButton(props: Props) {
  return <button type="button" {...props} className={styles.primary} />;
}
