'use client';

import React, { useId } from 'react';
import { ChevronDown } from 'lucide-react';
import { BLOOD_GROUPS, displayGroup, spokenGroup } from '@/lib/format';

interface BloodGroupPickerProps {
  value: string | null;
  onChange: (value: string | null) => void;
  /** Adds a "Not sure" option (value null). */
  allowUnknown?: boolean;
  /** Adds an "All" option (value 'ALL'), for browsing. */
  allowAll?: boolean;
  legend: string;
  hint?: string;
  error?: string;
}

/** Native radio inputs styled as large tiles: arrow keys, Space and screen readers work for free. */
export function BloodGroupPicker({ value, onChange, allowUnknown, allowAll, legend, hint, error }: BloodGroupPickerProps) {
  const name = useId();
  const hintId = `${name}-hint`;
  const errId = `${name}-err`;
  const options: { value: string | null; label: string; aria: string }[] = [
    ...(allowAll ? [{ value: 'ALL', label: 'All', aria: 'All blood groups' }] : []),
    ...BLOOD_GROUPS.map(g => ({ value: g as string, label: displayGroup(g), aria: spokenGroup(g) })),
    ...(allowUnknown ? [{ value: null, label: 'Not sure', aria: 'Not sure of the blood group' }] : []),
  ];
  return (
    <fieldset aria-describedby={[hint ? hintId : '', error ? errId : ''].filter(Boolean).join(' ') || undefined}>
      <legend className="field-label">{legend}</legend>
      {hint && <p id={hintId} className="-mt-1 mb-2 text-sm text-ink-3">{hint}</p>}
      <div className="grid gap-2 grid-cols-3 sm:grid-cols-4">
        {options.map(opt => {
          const checked = value === opt.value;
          return (
            <label
              key={opt.label}
              className={`relative flex items-center justify-center min-h-[52px] rounded-control border cursor-pointer select-none font-bold transition-colors duration-fast
                has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-info has-[:focus-visible]:outline-offset-2
                ${checked ? 'border-blood bg-blood-wash text-blood' : 'border-line-strong bg-surface text-ink hover:bg-sunken'}
                ${opt.value === null || opt.value === 'ALL' ? 'text-sm sm:col-span-4' : 'text-lg'}`}
            >
              <input
                type="radio"
                name={name}
                className="sr-only"
                checked={checked}
                onChange={() => onChange(opt.value)}
                aria-label={opt.aria}
              />
              {opt.label}
            </label>
          );
        })}
      </div>
      {error && <p id={errId} className="mt-2 text-sm font-bold text-blood">{error}</p>}
    </fieldset>
  );
}

/** Native <select> (best on mobile) with our field styling and chevron. */
export function SelectField({ label, value, onChange, options, id, disabled }: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  id?: string;
  disabled?: boolean;
}) {
  const autoId = useId();
  const selectId = id ?? autoId;
  return (
    <div>
      <label htmlFor={selectId} className="field-label">{label}</label>
      <div className="relative">
        <select
          id={selectId}
          value={value}
          disabled={disabled}
          onChange={e => onChange(e.target.value)}
          className="field appearance-none pr-10 cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
        >
          {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-ink-3" aria-hidden />
      </div>
    </div>
  );
}

export function CityPicker({ value, onChange, locations, label = 'City', id }: {
  value: string; onChange: (v: string) => void; locations: string[]; label?: string; id?: string;
}) {
  const cities = locations.includes(value) ? locations : [value, ...locations];
  return <SelectField id={id} label={label} value={value} onChange={onChange} options={cities.map(c => ({ value: c, label: c }))} />;
}
