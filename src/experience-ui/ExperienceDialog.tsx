import { useEffect, useId, useRef } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { Icon } from '../ui/Icon';
import './experience.css';

export function ExperienceDialog({ title, onClose, children, dismissible = true }: { title: string; onClose: () => void; children: ReactNode; dismissible?: boolean }) {
  const titleId = useId();
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    const previous = document.activeElement;
    panel.current?.focus({ preventScroll: true });
    return () => { if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true }); };
  }, []);
  function keydown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === 'Escape') { event.stopPropagation(); if (dismissible) onClose(); return; }
    if (event.key !== 'Tab') return;
    const buttons = [...(panel.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), select:not(:disabled), summary, [href], [tabindex="0"]') ?? [])].filter(element => element.getClientRects().length > 0);
    const first = buttons[0], last = buttons.at(-1);
    if (event.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  }
  return <div className="experience-overlay" onClick={event => { if (dismissible && event.target === event.currentTarget) onClose(); }}>
    <section className="experience-panel" role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} ref={panel} onKeyDown={keydown}>
      <header className="experience-header"><h2 id={titleId}>{title}</h2>{dismissible && <button type="button" className="btn btn-ghost btn-icon experience-close" aria-label={`关闭${title}`} onClick={onClose}><Icon name="close" /></button>}</header>
      <div className="experience-content">{children}</div>
    </section>
  </div>;
}
