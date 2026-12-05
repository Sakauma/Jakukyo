import type { ReactNode } from 'react';
import { Icon } from '../Icon';

/** Shared modal shell: scrim, header with title, scrolling body, optional footer. */
export function PanelDialog({ title, eyebrow, subtitle, onClose, children, footer, variant = '', closeLabel = '关闭面板' }: {
  title: string; eyebrow?: string; subtitle?: ReactNode; onClose: () => void; children: ReactNode; footer?: ReactNode; variant?: string; closeLabel?: string;
}) {
  return <div className={`overlay ${variant.includes('drawer') ? 'is-drawer' : ''}`} onClick={onClose}>
    <section className={`dialog ${variant}`} onClick={event => event.stopPropagation()} role="dialog" aria-modal="true" aria-label={title}>
      <header className="dialog-header">
        <div>
          {eyebrow && <p className="eyebrow">{eyebrow}</p>}
          <h2 className="dialog-title">{title}</h2>
          {subtitle && <p className="dialog-subtitle">{subtitle}</p>}
        </div>
        <button type="button" className="btn btn-ghost btn-icon dialog-close" aria-label={closeLabel} onClick={onClose}><Icon name="close" /></button>
      </header>
      <div className="dialog-body">{children}</div>
      {footer && <footer className="dialog-footer">{footer}</footer>}
    </section>
  </div>;
}
