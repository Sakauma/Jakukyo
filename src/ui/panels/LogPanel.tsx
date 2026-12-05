import { Icon } from '../Icon';
import { PanelDialog } from './PanelDialog';
import { displayScoringText } from '../../presentation/scoringText';
import type { GameLogEntry, ModeId } from '../../game/types';

/** A side drawer of everything the engine has announced this session. */
export function LogPanel({ modeName, difficulty, seed, modeId, players, log, onExport, onClose }: {
  modeName: string; difficulty: string; seed: string; modeId?: ModeId; players: string[]; log: GameLogEntry[]; onExport: () => void; onClose: () => void;
}) {
  return <PanelDialog variant="dialog-drawer" title="对局记录" eyebrow="记录" subtitle={<>{modeName} · {difficulty}<br />种子 <code>{seed}</code></>} onClose={onClose}
    footer={<button type="button" className="btn btn-quiet btn-sm" onClick={onExport}><Icon name="download" size={15} />导出牌谱</button>}>
    <div className="log-list">
      {log.map(entry => <div key={entry.id}><span>{String(entry.id).padStart(3, '0')}</span><p>{displayScoringText(entry.text, modeId, players)}</p></div>)}
      {!log.length && <p className="log-empty">这一桌还没有记录。</p>}
    </div>
  </PanelDialog>;
}
