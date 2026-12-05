import type { CSSProperties } from 'react';
import { Icon } from './Icon';
import type { IconName } from './Icon';
import { useHintProps } from '../presentation/PixelHints';
import { ClassicDeclaration } from '../presentation/PrintTurn';
import { riverLayout } from '../table/riverLayout';
import { SeatFlowers } from '../table/SeatFlowers';
import { TilePortrait } from '../table/TilePortrait';
import type { TableTheme } from '../table/themes';
import type { GameSnapshot, PlayerView } from '../game/types';

const format = (value: number) => value.toLocaleString('en-US');
const suitLabel = (suit?: string) => (({ m: '万', p: '筒', s: '条' } as Record<string, string>)[suit ?? ''] ?? suit ?? '');

export function RoundChip({ snapshot, isJapanese }: { snapshot: GameSnapshot; isJapanese: boolean }) {
  return <div className="round-chip" aria-label="局况">
    <span className="round-name">{snapshot.round.wind}{snapshot.round.hand} 局</span>
    {isJapanese && <><i /><span>{snapshot.round.honba} 本场</span></>}
    <i />
    <span>余牌<b>{snapshot.round.tilesLeft}</b></span>
  </div>;
}

export function DoraChip({ snapshot, theme }: { snapshot: GameSnapshot; theme: TableTheme }) {
  const { doraIndicators, wildcard } = snapshot.round;
  if (!doraIndicators.length && !wildcard) return null;
  return <div className="dora-chip">
    {doraIndicators.length > 0 && <><span className="eyebrow">宝牌指示牌</span><div>{doraIndicators.map((tile, index) => <TilePortrait key={`${index}-${tile}`} tile={tile} theme={theme} />)}</div></>}
    {wildcard && <div className="wildcard-chip"><span>百搭</span><TilePortrait tile={wildcard} theme={theme} /></div>}
  </div>;
}

/** One opponent's plate: wind medallion, name, score and public status. */
export function SeatPlate({ player, side, active, won, difficulty, unit, theme, pixelMode, onOpenRivers }: {
  player: PlayerView; side: number; active: boolean; won: boolean; difficulty: string; unit: string;
  theme: TableTheme; pixelMode: boolean; onOpenRivers: () => void;
}) {
  const hintProps = useHintProps();
  const layout = riverLayout(player.discards);
  return <div className={`seat seat-${side} ${active ? 'seat-active' : ''} ${won ? 'seat-won' : ''}`}>
    <div className="seat-avatar">{player.wind}{!pixelMode && <ClassicDeclaration seat={player.id} />}</div>
    <div className="seat-info">
      <div className="seat-name">{player.name}<span>{difficulty}</span></div>
      <div className="seat-points">{format(player.points)}<small>{unit}</small></div>
      <button type="button" className={`river-page-note ${layout.pages > 1 ? 'is-paged' : ''}`} onClick={onOpenRivers} {...hintProps('查看完整牌河')}>牌河 {layout.count} 张{layout.pages > 1 ? ` · 第 ${layout.page} 页` : ''}</button>
      <div className="seat-bonuses">
        {player.voidSuit && <span>缺{suitLabel(player.voidSuit)}</span>}
        {!!player.kita && <span>拔北 ×{player.kita}</span>}
        {!!player.flowers?.length && <span>花 ×{player.flowers.length}</span>}
        {player.hasWon && <span>已和{player.winCount && player.winCount > 1 ? ` ×${player.winCount}` : ''}</span>}
      </div>
    </div>
    {player.riichi ? <span className="badge badge-win riichi-badge">立直</span> : active ? <span className="thinking-dots" aria-label="思考中"><i /><i /><i /></span> : null}
    <SeatFlowers flowers={player.flowers} name={player.name} theme={theme} />
  </div>;
}

export interface TableToolsProps {
  inGame: boolean; mobileOpen: boolean;
  /** Classic play draws a two-column block of paper chips; pixel play keeps the labelled strip. */
  pixelMode?: boolean;
  exchangeThreeEnabled: boolean; autoExchangeThree: boolean; onAutoExchangeThree: (value: boolean) => void;
  riichiHints: boolean; onRiichiHints: (value: boolean) => void;
  autoSort: boolean; onAutoSort: (value: boolean) => void;
  onSort: () => void; canSort: boolean;
  view: 'perspective' | 'overhead'; onToggleView: () => void;
  sound: boolean; onToggleSound: () => void;
  onLog: () => void;
  onCloseMobile: () => void;
}

interface ToolChip { on?: boolean; disabled?: boolean; switchRole?: boolean; hint?: string; ariaLabel?: string }

/** The floating toolbar over the table rail. Classic play keeps it to two-character
 *  captions under each icon; the pixel room keeps its labelled strip. */
export function TableTools({ inGame, mobileOpen, pixelMode = false, exchangeThreeEnabled, autoExchangeThree, onAutoExchangeThree, riichiHints, onRiichiHints, autoSort, onAutoSort, onSort, canSort, view, onToggleView, sound, onToggleSound, onLog, onCloseMobile }: TableToolsProps) {
  const hintProps = useHintProps();
  const exchangePolicy = exchangeThreeEnabled && <label className="exchange-policy-quick"><span>换牌</span>
    <select aria-label="换三张托管方式" value={autoExchangeThree ? 'auto' : 'manual'} onChange={event => onAutoExchangeThree(event.target.value === 'auto')}><option value="manual">每局由我确认</option><option value="auto">自动换牌</option></select>
  </label>;

  if (!pixelMode) {
    const chip = (key: string, label: string, icon: IconName, onClick: () => void, options: ToolChip = {}) =>
      <button key={key} type="button" className={`tool-chip ${options.on ? 'is-on' : ''}`} role={options.switchRole ? 'switch' : undefined}
        aria-checked={options.switchRole ? !!options.on : undefined} aria-label={options.ariaLabel} disabled={options.disabled}
        {...(options.hint ? hintProps(options.hint) : {})} onClick={onClick}><Icon name={icon} size={17} /><span>{label}</span></button>;
    return <div id="table-tools" className={`table-tools ${mobileOpen ? 'mobile-open' : ''}`}
      onClick={event => { if (event.target instanceof Element && event.target.closest('button')) onCloseMobile(); }}
      onChange={event => { if (event.target instanceof HTMLSelectElement) onCloseMobile(); }}>
      {exchangePolicy}
      {inGame && <>
        {chip('assist', '听牌', 'eye', () => onRiichiHints(!riichiHints), { on: riichiHints, switchRole: true, ariaLabel: '听牌辅助', hint: '显示听张与向听' })}
        {chip('auto', '自动', 'sort', () => onAutoSort(!autoSort), { on: autoSort, switchRole: true, ariaLabel: '自动理牌', hint: '摸到牌后按花色自动排好' })}
        {chip('sort', '整理', 'sparkle', onSort, { disabled: !canSort, ariaLabel: '理牌', hint: '按万、筒、条、字牌整理，摸入牌保持最右' })}
      </>}
      {chip('view', '视角', 'view', onToggleView, { on: view === 'overhead', ariaLabel: view === 'overhead' ? '切换透视视角' : '切换俯视视角', hint: '切换视角' })}
      {chip('sound', '声音', sound ? 'sound' : 'mute', onToggleSound, { on: sound, ariaLabel: sound ? '关闭全部声音' : '打开全部声音' })}
      {inGame && chip('log', '记录', 'log', onLog, { ariaLabel: '查看对局记录' })}
    </div>;
  }

  return <div id="table-tools" className={`table-tools ${mobileOpen ? 'mobile-open' : ''}`}
    onClick={event => { if (event.target instanceof Element && event.target.closest('button')) onCloseMobile(); }}
    onChange={event => { if (event.target instanceof HTMLSelectElement) onCloseMobile(); }}>
    {inGame && <>
      {exchangePolicy}
      <button type="button" className={`sort-hand-button assist-quick ${riichiHints ? 'is-on' : ''}`} role="switch" aria-checked={riichiHints} aria-label="听牌辅助" {...hintProps('显示听张与向听')} onClick={() => onRiichiHints(!riichiHints)}><i />听牌辅助</button>
      <button type="button" className={`sort-hand-button auto-sort-quick ${autoSort ? 'is-on' : ''}`} role="switch" aria-checked={autoSort} aria-label="自动理牌" onClick={() => onAutoSort(!autoSort)}><i />自动理牌</button>
      <button type="button" className="sort-hand-button" onClick={onSort} disabled={!canSort} {...hintProps('按万、筒、条、字牌整理，摸入牌保持最右')}><Icon name="sort" size={16} />理牌</button>
    </>}
    <button type="button" className={`icon-button ${view === 'overhead' ? 'active' : ''}`} aria-label={view === 'overhead' ? '切换透视视角' : '切换俯视视角'} {...hintProps('切换视角')} onClick={onToggleView}><Icon name="view" /><span className="table-tool-label">切换视角</span></button>
    <button type="button" className="icon-button" aria-label={sound ? '关闭全部声音' : '打开全部声音'} onClick={onToggleSound}><Icon name={sound ? 'sound' : 'mute'} /><span className="table-tool-label">{sound ? '关闭声音' : '打开声音'}</span></button>
    {inGame && <button type="button" className="icon-button" aria-label="查看对局记录" onClick={onLog}><Icon name="log" /><span className="table-tool-label">对局记录</span></button>}
  </div>;
}

export function TableCaption({ highlightedTile, selectedName, inRiver, inMeld, fallback }: {
  highlightedTile: string | null; selectedName: string; inRiver: number; inMeld: number; fallback: string;
}) {
  return <div className={`table-caption ${highlightedTile ? 'river-selection-count' : ''}`} role={highlightedTile ? 'status' : undefined}>
    {highlightedTile ? <><strong>{selectedName}</strong><span>牌河 {inRiver} · 副露 {inMeld}</span></> : fallback}
  </div>;
}
