import { Icon } from './Icon';
import { useHintProps } from '../presentation/PixelHints';

export type RailTarget = 'stage' | 'rivers' | 'library' | 'stats' | 'help' | 'rules' | 'themes' | 'settings';

export interface RailProps {
  inGame: boolean;
  /** Which bookmark is pulled out: the stage itself, or the sheet/view on top of it. */
  active: RailTarget;
  mobileOpen: boolean; onToggleMobile: () => void;
  onStage: () => void; onRivers: () => void;
  onLibrary: () => void; onStats: () => void; onHelp: () => void;
  onRules: () => void; onThemes: () => void; onSettings: () => void;
  onLeave: () => void;
  toolsOpen: boolean; onToggleTools: () => void;
}

/** The classic spine: a column of paper bookmarks on the left edge of the window.
 *  The stage (lobby or table) is the first bookmark; everything else opens on top of it. */
export function Rail({ inGame, active, mobileOpen, onToggleMobile, onStage, onRivers, onLibrary, onStats, onHelp, onRules, onThemes, onSettings, onLeave, toolsOpen, onToggleTools }: RailProps) {
  const hintProps = useHintProps();
  const tab = (target: RailTarget, label: string, ariaLabel: string | undefined, onClick: () => void, hint?: string, extra = '') =>
    <button type="button" className={`rail-tab ${extra} ${active === target ? 'is-active' : ''}`} aria-label={ariaLabel} aria-current={active === target ? 'true' : undefined} onClick={onClick} {...(hint ? hintProps(hint) : {})}>
      <span>{label}</span>
    </button>;
  return <nav className="rail" aria-label="游戏导航">
    <button type="button" className="rail-seal" aria-label="雀境 返回大厅" onClick={onLeave}>雀</button>
    <button type="button" className="rail-menu" aria-label={mobileOpen ? '收起导航' : '打开导航'} aria-expanded={mobileOpen} onClick={onToggleMobile}><Icon name="menu" size={20} /></button>
    <div className={`rail-tabs ${mobileOpen ? 'is-open' : ''}`}>
      {tab('stage', inGame ? '牌桌' : '开局', inGame ? '回到牌桌' : '开局', onStage)}
      {inGame && tab('rivers', '牌河', '牌河全览', onRivers, '查看四家牌河与立直宣言牌')}
      {tab('library', '牌谱', inGame ? '保存并查看牌谱' : '牌谱库', onLibrary, inGame ? '保存当前对局并查看牌谱' : '本地牌谱与回放', 'rail-gap')}
      {tab('stats', '战绩', '本地战绩', onStats, '本地战绩')}
      {tab('help', '帮助', '新手帮助', onHelp, '新手帮助')}
      {tab('rules', '规则', undefined, onRules, undefined, 'rail-gap')}
      {tab('themes', '主题', '选择牌桌主题', onThemes, '牌桌主题')}
      {tab('settings', '设置', '游戏设置', onSettings)}
      {inGame && <button type="button" className="rail-tab rail-tools" aria-label="牌桌工具" aria-expanded={toolsOpen} onClick={onToggleTools}><span>工具</span></button>}
      {inGame && <button type="button" className="rail-tab rail-leave" aria-label="保存并返回大厅" onClick={onLeave} {...hintProps('保存并返回大厅')}><span>离桌</span></button>}
    </div>
  </nav>;
}
