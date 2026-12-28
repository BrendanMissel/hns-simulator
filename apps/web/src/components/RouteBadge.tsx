import styles from './RouteBadge.module.css';

export interface BadgeRoute {
  name: string;
  mode: 'rail' | 'rapidBus' | 'bus' | 'ferry' | 'other';
  color?: `#${string}`;
}

const ink = '#1b2a49';
const white = '#ffffff';
const unknownColor = '#5d5e60';

export function RouteBadge({ route }: { route: BadgeRoute }) {
  const background = route.color ?? unknownColor;
  const isMetro = route.mode === 'rail' || route.mode === 'rapidBus';
  return (
    <span
      className={isMetro ? styles.badge : `${styles.badge} ${styles.square}`}
      style={{ background, color: readableOn(background) }}
    >
      {route.name.replace(/ Line$/, '')}
    </span>
  );
}

export function WalkBadge() {
  return <span className={`${styles.badge} ${styles.walk}`}>Walk</span>;
}

function readableOn(background: string): string {
  return contrast(background, ink) > contrast(background, white) ? ink : white;
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

function luminance(hex: string): number {
  const channel = (start: number) => {
    const value = parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}
