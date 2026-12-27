import type { City } from '@hns/core';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import styles from './CityPicker.module.css';

interface Props {
  cities: readonly City[];
  city: City;
  onChange: (city: City) => void;
}

export function CityPicker({ cities, city, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (open) menu.current?.querySelector<HTMLElement>('[aria-checked=true]')?.focus();
  }, [open]);

  function close() {
    setOpen(false);
    button.current?.focus();
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }
    const items = [...(menu.current?.querySelectorAll('button') ?? [])];
    const current = items.findIndex((item) => item === document.activeElement);
    const next = {
      ArrowDown: (current + 1) % items.length,
      ArrowUp: (current - 1 + items.length) % items.length,
      Home: 0,
      End: items.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    items[next]?.focus();
  }

  return (
    <div
      className={styles.picker}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={button}
        type="button"
        tabIndex={0}
        className={styles.button}
        aria-label={`City: ${city.name}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen(!open)}
      >
        <span>{city.name}</span>
        <svg viewBox="0 0 12 8" aria-hidden="true">
          <path d="M1 1.5l5 5 5-5" />
        </svg>
      </button>
      {open && (
        <div
          ref={menu}
          id={menuId}
          className={styles.menu}
          role="menu"
          aria-label="City"
          onKeyDown={onKeyDown}
        >
          <p aria-hidden="true">City</p>
          {cities.map((option) => (
            <button
              key={option.id}
              type="button"
              role="menuitemradio"
              tabIndex={-1}
              aria-checked={option.id === city.id}
              onClick={() => {
                onChange(option);
                close();
              }}
            >
              {option.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
