import { cleanStop } from '../lib/clean-stop.ts';
import { clock, clockWithoutPeriod } from '../lib/clock.ts';
import styles from './JourneySteps.module.css';
import { RouteBadge, WalkBadge, type BadgeRoute } from './RouteBadge.tsx';

export interface JourneyStep {
  route: BadgeRoute | 'walk';
  to: string;
  depart: number;
  arrive: number;
}

interface Props {
  steps: readonly JourneyStep[];
  timeZone: string;
}

const shortestWalkSeconds = 45;

export function JourneySteps({ steps, timeZone }: Props) {
  const shown = steps.filter(
    ({ route, depart, arrive }) => route !== 'walk' || arrive - depart > shortestWalkSeconds,
  );
  return (
    <ol className={styles.steps}>
      {shown.map(({ route, to, depart, arrive }, index) => (
        <li key={index}>
          <span className={styles.time}>{clockWithoutPeriod(depart, timeZone)}</span>
          {route === 'walk' ? <WalkBadge /> : <RouteBadge route={route} />}
          <span>
            {route === 'walk' ? 'Walk to' : 'Ride to'} <b>{cleanStop(to)}</b>
            <small>
              {Math.max(1, Math.round((arrive - depart) / 60))} min, arrive{' '}
              {clock(arrive, timeZone)}
            </small>
          </span>
        </li>
      ))}
    </ol>
  );
}
