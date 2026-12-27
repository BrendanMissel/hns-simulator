import { EmptyMessage } from '../components/Message.tsx';
import { reachMap } from '../site-map.ts';
import { Page } from './Page.tsx';

export default function ReachMap() {
  return (
    <Page title={reachMap.name} lead={`${reachMap.description}.`}>
      <EmptyMessage title="Not ready yet">
        This page will show the stations you can reach before time runs out.
      </EmptyMessage>
    </Page>
  );
}
