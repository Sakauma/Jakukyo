import type { ReactNode } from 'react';
import { Icon } from './Icon';

/** A labelled on/off control. The accessible name is always supplied by the caller. */
export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (next: boolean) => void; label: string; disabled?: boolean }) {
  return <button type="button" className={`switch ${checked ? 'on' : ''}`} role="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={() => onChange(!checked)}><span /></button>;
}

export interface SegmentedOption<T extends string> { value: T; label: string; disabled?: boolean; hint?: string }

/** Mutually exclusive choices, shown as one connected control. */
export function Segmented<T extends string>({ label, value, options, onChange, grow = false, className = '', hintProps }: {
  label: string; value: T; options: SegmentedOption<T>[]; onChange: (value: T) => void;
  grow?: boolean; className?: string; hintProps?: (message?: string) => Record<string, unknown>;
}) {
  return <div className={`segmented ${grow ? 'segmented-grow' : ''} ${className}`} role="group" aria-label={label}>
    {options.map(option => <button key={option.value} type="button" aria-pressed={value === option.value} className={value === option.value ? 'is-selected' : ''} disabled={option.disabled} {...(hintProps && option.hint ? hintProps(option.hint) : {})} onClick={() => onChange(option.value)}>{option.label}</button>)}
  </div>;
}

export function VolumeSlider({ label, value, onChange, disabled }: { label: string; value: number; onChange: (value: number) => void; disabled: boolean }) {
  return <label className={`volume-slider ${disabled ? 'volume-disabled' : ''}`}>
    <span>{label}</span>
    <input type="range" min="0" max="100" step="1" value={Math.round(value * 100)} aria-label={label} disabled={disabled} onChange={event => onChange(Number(event.target.value) / 100)} />
    <output>{Math.round(value * 100)}%</output>
  </label>;
}

/** A labelled row inside a dialog: title, optional description, control on the right. */
export function Field({ label, description, children, as = 'div' }: { label: string; description?: string; children: ReactNode; as?: 'div' | 'label' }) {
  const Tag = as;
  return <Tag className="field"><span><strong>{label}</strong>{description && <small>{description}</small>}</span>{children}</Tag>;
}

export function GroupTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return <div className="section-head"><h3>{children}</h3>{aside && <span>{aside}</span>}</div>;
}

export function EmptyState({ icon, title, description, action }: { icon: Parameters<typeof Icon>[0]['name']; title: string; description?: string; action?: ReactNode }) {
  return <div className="empty-state"><span className="empty-state-mark" aria-hidden="true"><Icon name={icon} size={26} /></span><strong>{title}</strong>{description && <p>{description}</p>}{action}</div>;
}
