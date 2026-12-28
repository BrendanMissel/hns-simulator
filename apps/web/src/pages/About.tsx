import { about } from '../site-map.ts';
import { Page } from './Page.tsx';
import styles from './Page.module.css';

export default function About() {
  return (
    <Page title={about.name} lead="An unofficial tool for planning hides on Twin Cities transit.">
      <div className={styles.text}>
        <p>Not connected to any show or to Metro Transit.</p>
        <h2>Credits</h2>
        <p>
          Schedules and live predictions will come from Metro Transit. Map data will be ©{' '}
          <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors.
        </p>
        <p>
          The typeface is Overpass, used under the{' '}
          <a href="/overpass-license.txt">SIL Open Font License</a>.
        </p>
      </div>
    </Page>
  );
}
