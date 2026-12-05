import type { CSSProperties } from 'react';
import { Icon } from '../Icon';
import { PanelDialog } from './PanelDialog';
import { useHintProps } from '../../presentation/PixelHints';
import { TilePortrait } from '../../table/TilePortrait';
import { getTheme, TABLE_THEMES } from '../../table/themes';
import type { TableTheme, ThemeId } from '../../table/themes';

/** A small top-down table: rail, felt and a row of tiles in the room's own colours. */
export function ThemePicker({ value, onChange, pixel }: { value: ThemeId; onChange: (id: ThemeId) => void; pixel: boolean }) {
  const hintProps = useHintProps();
  return <div className="theme-options" role="group" aria-label="牌桌主题">
    {TABLE_THEMES.map(room => getTheme(room.id, pixel)).map(theme => {
      const selected = value === theme.id;
      return <button key={theme.id} type="button" className={`theme-option ${selected ? 'selected' : ''}`} aria-pressed={selected} aria-label={theme.name} onClick={() => onChange(theme.id)} {...hintProps(theme.subtitle)}>
        <span className="theme-sample" aria-hidden="true" style={{ '--swatch-felt': theme.felt, '--swatch-rail': theme.rail, '--swatch-trim': theme.trim, '--swatch-back': theme.tileBack, '--swatch-face': theme.tileFace } as CSSProperties}>
          <i /><i /><i /><i className="is-face" /><i />
        </span>
        <span className="theme-name">{theme.name}</span>
        <span className="theme-subtitle" aria-hidden="true">{theme.subtitle}</span>
        <span className="theme-check" aria-hidden="true"><Icon name="check" size={14} /></span>
      </button>;
    })}
  </div>;
}

export function ThemesPanel({ value, pixel, onChange, onClose }: { value: ThemeId; pixel: boolean; onChange: (id: ThemeId) => void; onClose: () => void }) {
  return <PanelDialog title="换一桌风景" eyebrow="主题" subtitle="牌桌、牌背和界面会一起换色。" onClose={onClose}>
    <ThemePicker value={value} pixel={pixel} onChange={onChange} />
  </PanelDialog>;
}

export function PixelModeCard({ active, themeId, onToggle }: { active: boolean; themeId: ThemeId; onToggle: () => void }) {
  return <button type="button" className={`pixel-setting ${active ? 'is-on' : ''}`} role="switch" aria-label="像素模式" aria-checked={active} aria-describedby="pixel-mode-hint" onClick={onToggle}>
    <span className="pixel-setting-art" aria-hidden="true"><TilePortrait tile="s1" theme={getTheme(themeId, true)} /></span>
    <span className="pixel-setting-copy"><strong>像素模式</strong><small id="pixel-mode-hint">使用点阵字和像素牌面，手牌始终正面显示。</small></span>
    <span className={`switch ${active ? 'on' : ''}`} aria-hidden="true"><span /></span>
  </button>;
}
