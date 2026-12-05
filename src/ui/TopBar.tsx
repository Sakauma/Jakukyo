import type { ReactNode } from 'react';
import { Icon } from './Icon';
import { useHintProps } from '../presentation/PixelHints';
import { TilePortrait } from '../table/TilePortrait';
import type { TableTheme } from '../table/themes';

export function TopBar({ theme, pixelMode, heading, detail, round, onLeave, children }: {
  theme: TableTheme; pixelMode: boolean; heading: string; detail: string | null;
  /** The live round readout, shown inside the centre rail (classic layout only). */
  round?: ReactNode; onLeave: () => void; children: ReactNode;
}) {
  return <header className="topbar">
    <button className="brand" onClick={onLeave} aria-label="雀境 返回大厅">
      <span className="brand-seal" aria-hidden="true">{pixelMode ? <TilePortrait tile="s1" theme={theme} /> : '雀'}</span>
      <span className="brand-name">雀境</span>
      {pixelMode && <span className="pixel-wordmark" aria-hidden="true">JAKUKYO PIXEL</span>}
    </button>
    <div className="game-heading">{round}<span className="small-dot" /><span>{heading}</span>{detail && <><span className="heading-divider" /><span className="muted">{detail}</span></>}</div>
    {children}
  </header>;
}

export interface ClassicNavProps {
  inGame: boolean;
  mobileToolsOpen: boolean; onToggleMobileTools: () => void;
  onRivers: () => void; onLibrary: () => void; onStats: () => void; onHelp: () => void;
  onRules: () => void; onThemes: () => void; onSettings: () => void; onLeave: () => void;
}

/** The classic (non-pixel-desktop) navigation: records, rules, look and settings. */
export function ClassicNav({ inGame, mobileToolsOpen, onToggleMobileTools, onRivers, onLibrary, onStats, onHelp, onRules, onThemes, onSettings, onLeave }: ClassicNavProps) {
  const hintProps = useHintProps();
  return <>
    <button type="button" className="icon-button mobile-tools-toggle" aria-label="牌桌工具" aria-expanded={mobileToolsOpen} aria-controls="table-tools" onClick={onToggleMobileTools}><Icon name="menu" /></button>
    <nav className="header-actions" aria-label="游戏工具">
      {inGame && <div className="nav-group">
        <button type="button" className="nav-button river-open-button" aria-label="牌河全览" aria-haspopup="dialog" onClick={onRivers}><Icon name="river" /><span>牌河</span></button>
      </div>}
      <div className="nav-group">
        <button type="button" className="nav-button experience-nav" onClick={onLibrary} aria-label={inGame ? '保存并查看牌谱' : '牌谱库'} {...hintProps(inGame ? '保存当前对局并查看牌谱' : '本地牌谱与回放')}><Icon name="log" /><span>牌谱</span></button>
        <button type="button" className="nav-button experience-nav" onClick={onStats} aria-label="本地战绩" {...hintProps('本地战绩')}><Icon name="chart" /><span>战绩</span></button>
        <button type="button" className="nav-button experience-nav" onClick={onHelp} aria-label="新手帮助" {...hintProps('新手帮助')}><Icon name="help" /><span>帮助</span></button>
      </div>
      <div className="nav-group">
        <button type="button" className="nav-button" onClick={onRules}><Icon name="book" /><span>规则</span></button>
        <button type="button" className="nav-button" onClick={onThemes} aria-label="选择牌桌主题" {...hintProps('牌桌主题')}><Icon name="palette" /><span>主题</span></button>
        <button type="button" className="nav-button" onClick={onSettings} aria-label="游戏设置"><Icon name="settings" /><span>设置</span></button>
      </div>
      {inGame && <div className="nav-group">
        <button type="button" className="nav-button" onClick={onLeave} aria-label="保存并返回大厅" {...hintProps('保存并返回大厅')}><Icon name="home" /><span>大厅</span></button>
      </div>}
    </nav>
  </>;
}
