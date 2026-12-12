'use client';

import { useState } from 'react';
import { MALAYSIA_CITIES } from '@/adapters/Constants';

const OTHER = '__other__';

type Props = {
  /** The selected Malaysian state; the list shows that state's cities. */
  state: string;
  value: string;
  onChange: (city: string) => void;
  /** Classes for the dropdown and for the "other city" text box. */
  className?: string;
  required?: boolean;
};

/**
 * City dropdown for Malaysian addresses: the cities of the chosen state, plus
 * "Other city" for a town that is not listed, which opens a text box.
 */
export default function MalaysiaCitySelect({ state, value, onChange, className = '', required }: Props) {
  const cities = MALAYSIA_CITIES[state] || [];
  const listed = cities.includes(value);
  const [typing, setTyping] = useState(false);
  const showOther = Boolean(state) && (typing || (value !== '' && !listed));

  return (
    <>
      <select
        required={required}
        disabled={!state}
        value={showOther ? OTHER : listed ? value : ''}
        onChange={(e) => {
          if (e.target.value === OTHER) {
            setTyping(true);
            onChange('');
          } else {
            setTyping(false);
            onChange(e.target.value);
          }
        }}
        className={`${className} disabled:opacity-60`}
        aria-label="City"
      >
        <option value="">{state ? 'Select city' : 'Select state first'}</option>
        {cities.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
        {state && <option value={OTHER}>Other city…</option>}
      </select>
      {showOther && (
        <input
          type="text"
          required={required}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Type your city"
          className={`${className} mt-2`}
          aria-label="Other city"
          autoFocus
        />
      )}
    </>
  );
}
