import { ErrorMessage } from '../components/Message.tsx';
import styles from './Page.module.css';

export function PageFailed({ name }: { name: string }) {
  return (
    <div className={styles.page}>
      <ErrorMessage
        title={`${name} didn’t load`}
        action={{ label: 'Reload', onClick: () => window.location.reload() }}
      >
        The app may have been updated since you opened it. Reloading gets the latest version.
      </ErrorMessage>
    </div>
  );
}
