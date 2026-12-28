import styles from './Slider.module.css';

interface Props {
  label: string;
  value: number;
  valueText: string;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  disabled?: boolean;
}

export function Slider({ label, valueText, onChange, ...input }: Props) {
  return (
    <input
      {...input}
      className={styles.slider}
      type="range"
      aria-label={label}
      aria-valuetext={valueText}
      onChange={(event) => onChange(event.target.valueAsNumber)}
    />
  );
}
