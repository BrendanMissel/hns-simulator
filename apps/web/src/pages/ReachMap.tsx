import { EmptyMessage } from '../components/Message.tsx';
import { Page } from './Page.tsx';

export default function ReachMap() {
  return (
    <Page title="Reach map" lead="How far you can get, and where to hide.">
      <EmptyMessage title="Not ready yet">
        This page will show the stations you can reach before time runs out.
      </EmptyMessage>
    </Page>
  );
}
