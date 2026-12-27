import { EmptyMessage } from '../components/Message.tsx';
import { onTheGo } from '../site-map.ts';
import { Page } from './Page.tsx';

export default function OnTheGo() {
  return (
    <Page title={onTheGo.name} lead={`${onTheGo.description}.`}>
      <EmptyMessage title="Not ready yet">
        This page will list the places you can still get to from where you are.
      </EmptyMessage>
    </Page>
  );
}
