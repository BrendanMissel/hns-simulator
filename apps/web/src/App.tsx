import { appName } from './app-name.ts';
import { StationSign } from './components/StationSign.tsx';

export function App() {
  return (
    <main>
      <StationSign title={appName}>Nothing to see yet.</StationSign>
    </main>
  );
}
