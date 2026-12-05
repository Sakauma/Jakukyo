import type { ReactNode } from 'react';
import { Icon } from './Icon';
import { useHintProps } from '../presentation/PixelHints';
import { ClassicDeclaration } from '../presentation/PrintTurn';
import { ResponseFeedback } from '../assist-ui/ResponseFeedback';
import { SeatFlowers } from '../table/SeatFlowers';
import { TilePortrait } from '../table/TilePortrait';
import { tileName } from '../table/tileTextures';
import { DIFFICULTIES } from '../game/ai/types';
import type { GameSnapshot, HandTile, LegalAction, PlayerView, QuickControls, RonNotice } from '../game/types';
import type { TableTheme } from '../table/themes';

const format = (value: number) => value.toLocaleString('en-US');
const suitLabel = (suit?: string) => (({ m: '万', p: '筒', s: '条' } as Record<string, string>)[suit ?? ''] ?? suit ?? '');
const quickItems: Array<{ key: keyof QuickControls; label: string; description: string }> = [
  { key: 'autoWin', label: '自动和牌', description: '当前操作允许和牌时，自动确认自摸或荣和' },
  { key: 'autoDiscard', label: '自动摸切', description: '没有待确认的和牌时，自动打出可合法舍弃的摸入牌' },
  { key: 'noCall', label: '不鸣牌', description: '自动跳过吃碰杠响应，保留和牌机会' },
];

export function QuickControlButtons({ value, onChange, settings = false, activeOnly = false }: {
  value: QuickControls; onChange: (change: Partial<QuickControls>) => void; settings?: boolean; activeOnly?: boolean;
}) {
  const hintProps = useHintProps();
  const visible = activeOnly ? quickItems.filter(item => value[item.key]) : quickItems;
  if (!visible.length) return null;
  return <div className={`quick-controls ${settings ? 'quick-controls-settings' : ''}`} role="group" aria-label={settings ? '快捷操作设置' : '快捷操作'}>
    {visible.map(item => <button key={item.key} type="button" role="switch" aria-checked={value[item.key]} aria-label={`${settings ? '设置' : ''}${item.label}`} {...hintProps(item.description)} className={value[item.key] ? 'is-on' : ''} onClick={() => onChange({ [item.key]: !value[item.key] })}><i />{item.label}{activeOnly && <span aria-hidden="true"> ×</span>}</button>)}
  </div>;
}

export function ActionButton({ action, theme, onAction }: { action: LegalAction; theme: TableTheme; onAction: (action: LegalAction) => void }) {
  const hintProps = useHintProps();
  const win = action.type === 'ron' || action.type === 'tsumo';
  const pass = action.type === 'pass';
  return <button type="button" className={`btn action-button ${win ? 'btn-win win-button' : ''} ${pass ? 'btn-quiet pass-button' : ''}`}
    aria-label={`${action.label}${action.tiles?.length ? ` ${action.tiles.map(tileName).join(' ')}` : ''}`} {...hintProps(action.description)} onClick={() => onAction(action)}>
    <span>{action.label}</span>
    {!!action.tiles?.length && <span className="action-tiles" aria-hidden="true">{action.tiles.map((tile, index) => <TilePortrait key={`${index}-${tile}`} tile={tile} theme={theme} />)}</span>}
  </button>;
}

export interface PlayDockProps {
  snapshot: GameSnapshot;
  theme: TableTheme;
  pixelMode: boolean;
  human: PlayerView | undefined;
  unit: string;
  busy: boolean;
  // prompt
  hasResponseFeedback: boolean;
  winAction: LegalAction | undefined;
  ronNotice: RonNotice | null;
  promptTitle: string;
  promptDetail: string | null;
  latestLine: string | null;
  furiten: boolean;
  onHelp: () => void; helpLabel: string;
  quickControls: QuickControls; onQuickControls: (change: Partial<QuickControls>) => void;
  showQuickControls: boolean; quickControlsActiveOnly: boolean;
  // actions
  specialActions: LegalAction[]; winActions: LegalAction[];
  canRiichi: boolean; riichiMode: boolean; onToggleRiichi: () => void;
  ownTurn: boolean;
  selectedTile: HandTile | undefined;
  selectedAction: LegalAction | undefined;
  onAction: (action: LegalAction) => void;
  waitingLabel: string | null;
  // autoplay
  desktopPlay: boolean;
  autoPlay: boolean; onToggleAutoPlay: () => void;
  autoDifficultyValue: string; onAutoDifficulty: (value: string) => void; tableDifficulty: string;
  // keyboard-accessible hand
  hasPixelRack: boolean;
  selectable: HandTile[];
  onFocusTile: (tile: HandTile) => void;
  onSelectTile: (tile: HandTile) => void;
}

/** The bottom console: who you are, what the table wants, and the actions you can take. */
export function PlayDock(props: PlayDockProps) {
  const { snapshot, theme, pixelMode, human, unit, busy, hasResponseFeedback, winAction, ronNotice, promptTitle, promptDetail, latestLine, furiten, onHelp, helpLabel, quickControls, onQuickControls, showQuickControls, quickControlsActiveOnly, specialActions, winActions, canRiichi, riichiMode, onToggleRiichi, ownTurn, selectedTile, selectedAction, onAction, waitingLabel, desktopPlay, autoPlay, onToggleAutoPlay, autoDifficultyValue, onAutoDifficulty, tableDifficulty, hasPixelRack, selectable, onFocusTile, onSelectTile } = props;
  const hintProps = useHintProps();
  const turn = !!snapshot.actions.some(action => action.type === 'discard');
  return <section className={`play-dock ${hasResponseFeedback ? 'has-response-feedback' : ''}`} aria-label="我的手牌与操作" inert={busy}>
    <div className="my-seat">
      <span className={`my-avatar ${turn ? 'is-turn' : ''}`}>{human?.wind ?? '东'}{!pixelMode && <ClassicDeclaration seat={snapshot.humanId} />}</span>
      <div>
        <div className="my-name">你 <span>{human?.dealer ? '庄家' : '玩家'}</span>{human?.riichi && <b>立直</b>}{human?.voidSuit && <b>缺{suitLabel(human.voidSuit)}</b>}{human?.hasWon && <b>已和</b>}</div>
        <strong>{format(human?.points ?? 0)}<small>{unit}</small></strong>
        <div className="my-bonuses">{!!human?.flowers?.length && `花 ×${human.flowers.length} `}{!!human?.kita && `拔北 ×${human.kita}`}</div>
      </div>
      <SeatFlowers flowers={human?.flowers} name="你" theme={theme} own />
    </div>

    <div className="turn-prompt" aria-live="polite">
      {hasResponseFeedback ? <ResponseFeedback winAction={winAction} notice={ronNotice} players={snapshot.players} onHelp={onHelp} helpLabel={helpLabel} /> : <>
        <div className="prompt-title"><span className={`status-dot ${turn || snapshot.phase === 'exchange' ? 'your-turn' : ''}`} />{promptTitle}{furiten && <span className="badge badge-win">振听</span>}</div>
        {promptDetail && <div className="prompt-detail">{promptDetail}</div>}
        {latestLine && <div className="prompt-detail desk-latest">上一打 · {latestLine}</div>}
      </>}
      {showQuickControls && <QuickControlButtons value={quickControls} onChange={onQuickControls} activeOnly={quickControlsActiveOnly} />}
    </div>

    <div className="response-actions">
      {winActions.length > 0 && <div className="win-actions" aria-label="和牌操作">{winActions.map(action => <ActionButton key={action.id} action={action} theme={theme} onAction={onAction} />)}</div>}
      <div className="game-actions">
        {specialActions.map(action => <ActionButton key={action.id} action={action} theme={theme} onAction={onAction} />)}
        {canRiichi && <button type="button" className={`btn action-button riichi-action ${riichiMode ? 'is-armed' : ''}`} onClick={onToggleRiichi}>{riichiMode ? '取消立直' : '立直'}</button>}
        {ownTurn && <button type="button" className="btn btn-primary discard-button" disabled={!selectedAction} onClick={() => selectedAction && onAction(selectedAction)}>
          {selectedTile ? <TilePortrait tile={selectedTile.tile} theme={theme} /> : null}
          <span>{riichiMode ? '立直 · ' : ''}{selectedTile ? `打出 ${selectedTile.label || tileName(selectedTile.tile)}` : '选一张牌'}</span>
          <Icon name="arrow" />
        </button>}
        {waitingLabel && <span className="waiting-label"><span className="thinking-dots"><i /><i /><i /></span>{waitingLabel}</span>}
      </div>
    </div>

    {desktopPlay ? autoPlay && <button type="button" className="btn btn-quiet desk-takeover" aria-label="接管对局" onClick={onToggleAutoPlay}>托管中 · 接管</button> : <div className="auto-control">
      <button type="button" className={`btn btn-ghost btn-icon ${autoPlay ? 'is-active' : ''}`} {...hintProps(autoPlay ? '关闭托管' : '开启托管')} aria-label={autoPlay ? '接管对局' : '开启托管'} aria-pressed={autoPlay} onClick={onToggleAutoPlay}><Icon name="bot" size={20} /></button>
      <span>{autoPlay ? '接管' : '托管'}</span>
      <label className="auto-difficulty-control" {...hintProps('托管等级')}>
        <select aria-label="托管等级" value={autoDifficultyValue} onChange={event => onAutoDifficulty(event.target.value)}>
          <option value="match">跟随电脑 · {tableDifficulty}</option>
          {DIFFICULTIES.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
        </select>
      </label>
    </div>}

    {!hasPixelRack && <div className="accessible-hand" aria-label="可选手牌">{selectable.map(tile => <button key={tile.id} type="button" onFocus={() => onFocusTile(tile)} onClick={() => onSelectTile(tile)} aria-label={`选择${tile.label || tileName(tile.tile)}${tile.drawn ? '，摸入牌' : ''}`}>{tile.label || tileName(tile.tile)}</button>)}</div>}
  </section>;
}

export function DockSpacer({ children }: { children: ReactNode }) { return <>{children}</>; }
