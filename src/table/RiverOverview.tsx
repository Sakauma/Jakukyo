import { useHintProps } from '../presentation/PixelHints';
import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import type { GameSnapshot } from '../game/types';
import { RIVER_COLUMNS, visibleDiscards } from './riverLayout';
import { TilePortrait } from './TilePortrait';
import { IndexedRiverTile } from './IndexedRiverTile';
import type { TableTheme } from './themes';
import { tileName } from './tileTextures';
import { getRiverMatches } from '../presentation/riverMatches';
import { Icon } from '../ui/Icon';
import './riverOverview.css';

/** Every discard on the table, in the order it was played. */
export function RiverOverview({ snapshot, theme, onClose, highlightedTile = null, initialSeat }: { snapshot: GameSnapshot; theme: TableTheme; onClose: () => void; highlightedTile?: string | null; initialSeat?: number }) {
  const hintProps = useHintProps();
  const matches = getRiverMatches(snapshot.players, highlightedTile, snapshot);
  const dialog = useRef<HTMLElement>(null);
  const [seat, setSeat] = useState<number | 'all'>(() => initialSeat ?? (window.matchMedia('(orientation:landscape) and (max-height:500px) and (max-width:1100px)').matches ? snapshot.humanId : 'all'));
  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialog.current?.querySelector<HTMLButtonElement>('[data-river-seat][aria-pressed="true"]')?.focus();
    return () => { if (opener?.isConnected) opener.focus(); };
  }, []);
  const selectSeat = (next: number | 'all') => {
    setSeat(next);
    dialog.current?.querySelector<HTMLButtonElement>(`[data-river-seat="${next}"]`)?.focus();
  };
  const containKeys = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); onClose(); return; }
    if (event.key !== 'Tab') return;
    const buttons = Array.from(dialog.current?.querySelectorAll<HTMLButtonElement>('button:not([disabled])') ?? []);
    const first = buttons[0], last = buttons.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  };
  const players = seat === 'all' ? snapshot.players : snapshot.players.filter(player => player.id === seat);
  return <div className="overlay river-overlay" onClick={onClose}><section ref={dialog} className="dialog dialog-xl river-overview" role="dialog" aria-modal="true" aria-labelledby="river-title" onClick={event => event.stopPropagation()} onKeyDown={containKeys}>
    <header className="dialog-header">
      <div>
        <p className="eyebrow">牌桌</p>
        <h2 className="dialog-title" id="river-title">牌河全览</h2>
        <p className="dialog-subtitle">四家弃牌按打出顺序排列，横放的牌是立直宣言牌。</p>
      </div>
      <button type="button" className="btn btn-ghost btn-icon dialog-close" aria-label="关闭牌河全览" onClick={onClose}><Icon name="close" /></button>
    </header>
    <div className="dialog-body">
      <div className="river-view-tabs segmented" role="group" aria-label="查看哪家牌河">
        <button type="button" data-river-seat="all" aria-pressed={seat === 'all'} onClick={() => selectSeat('all')}>全桌</button>
        {snapshot.players.map(player => <button type="button" key={player.id} data-river-seat={player.id} aria-pressed={seat === player.id} onClick={() => selectSeat(player.id)}>{player.wind} · {player.name}</button>)}
      </div>
      {matches.tile && <p className="river-match-summary"><strong>{tileName(matches.tile)}</strong><span>牌河 {matches.inRiverCount} · 副露 {matches.inMeldCount}</span></p>}
      <div className={`river-overview-grid ${seat !== 'all' ? 'is-single' : ''}`}>{players.map(player => {
        const tiles = visibleDiscards(player.discards);
        const playerMatches = matches.byPlayer.find(item => item.playerId === player.id)!;
        return <article className="river-history card" key={player.id}><header><div>{seat === 'all' ? <button type="button" className="river-player-focus" aria-label={`放大${player.name}的牌河`} onClick={() => selectSeat(player.id)}>{player.wind} · {player.name}<span aria-hidden="true">↗</span></button> : <strong className="river-player-name">{player.wind} · {player.name}</strong>}{matches.tile && <b className="river-match-count">牌河 {playerMatches.inRiverCount} · 副露 {playerMatches.inMeldCount}</b>}</div><span>{tiles.length} 张</span></header>
          {tiles.length ? Array.from({ length: Math.ceil(tiles.length / RIVER_COLUMNS) }, (_, row) => <div className="river-history-row" key={row}><small>{row * RIVER_COLUMNS + 1}</small>{tiles.slice(row * RIVER_COLUMNS, (row + 1) * RIVER_COLUMNS).map(tile => theme.pixel
            ? <IndexedRiverTile key={tile.sourceIndex} className="river-history-tile" tile={tile} theme={theme} match={playerMatches.inRiverIndices.includes(tile.sourceIndex)} latest={snapshot.lastDiscard?.playerId === player.id && snapshot.lastDiscard.riverIndex === tile.sourceIndex} />
            : <span key={tile.sourceIndex} className={`river-history-tile ${tile.sideways ? 'is-riichi' : ''}`} {...hintProps(tile.sideways ? `${tileName(tile.tile)} · 立直宣言牌` : undefined)}><TilePortrait tile={tile.tile} theme={theme} matched={playerMatches.inRiverIndices.includes(tile.sourceIndex)} /></span>)}</div>) : <p className="river-empty">尚未出牌</p>}
        </article>;
      })}</div>
    </div>
  </section></div>;
}
