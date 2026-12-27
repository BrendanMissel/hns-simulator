import { EmptyMessage } from '../components/Message.tsx';
import { Page } from './Page.tsx';

export default function OnTheGo() {
  return (
    <Page title="On the go" lead="What you can still reach during a game.">
      <EmptyMessage title="Not ready yet">
        This page will list the places you can still get to from where you are.
      </EmptyMessage>
    </Page>
  );
}
