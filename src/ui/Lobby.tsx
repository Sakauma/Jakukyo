import type { CSSProperties } from 'react';
import { Icon } from './Icon';
import { Segmented } from './controls';
import { useHintProps } from '../presentation/PixelHints';
import { getMode, MODES } from '../game/catalog';
import { normalizeSichuanOptions, sichuanRuleSummary } from '../game/variants/sichuan';
import { DIFFICULTIES } from '../game/ai/types';
import type { Difficulty } from '../game/ai/types';
import type { ModeId, SavedGame, SessionOptions, SichuanOptions } from '../game/types';
import type { TableTheme } from '../table/themes';

const FAMILIES = ['全部', '日本', '竞技', '四川', '华南', '地方'];
const japanese = (mode: string) => mode === 'riichi' || mode === 'sanma';
type MatchLength = NonNullable<SessionOptions['matchLength']>;
const LENGTH_LABELS: Record<string, string> = { single: '单局练习', east: '东风战', hanchan: '东南半庄', endless: '无限模式' };

function SichuanRules({ value, onChange }: { value: SichuanOptions; onChange: (value: SichuanOptions) => void }) {
  return <div className="sichuan-options" role="group" aria-label="四川计分规则">
    <label>封顶<select aria-label="四川封顶番数" value={value.fanCap} onChange={event => onChange(normalizeSichuanOptions({ ...value, fanCap: event.target.value === 'none' ? 'none' : Number(event.target.value), version: 2 }))}>{[3, 4, 5, 6, 8].map(fan => <option key={fan} value={fan}>{fan} 番</option>)}<option value="none">不封顶</option></select></label>
    <label>自摸<select aria-label="四川自摸计分" value={value.selfDraw} onChange={event => onChange(normalizeSichuanOptions({ ...value, selfDraw: event.target.value, version: 2 }))}><option value="base">加底</option><option value="fan">加番</option></select></label>
    <label className="sichuan-extra"><input type="checkbox" checked={value.menqingZhongzhang} onChange={event => onChange({ ...value, version: 2, menqingZhongzhang: event.target.checked })} />门清 / 中张</label>
  </div>;
}

/** A few ordered choices behind two arrows: the current one in the middle, no list to open. */
function Stepper<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: Array<{ value: T; label: string }>; onChange: (value: T) => void;
}) {
  const index = Math.max(0, options.findIndex(option => option.value === value));
  const previous = options[index - 1], next = options[index + 1];
  return <div className="stepper" role="group" aria-label={label}>
    <span className="stepper-label">{label}</span>
    <div className="stepper-box">
      <button type="button" className="stepper-arrow is-prev" aria-label={`上一档${label}`} disabled={!previous} onClick={() => previous && onChange(previous.value)}><Icon name="chevron" size={16} /></button>
      <span className="stepper-value">{options[index]?.label}</span>
      <button type="button" className="stepper-arrow is-next" aria-label={`下一档${label}`} disabled={!next} onClick={() => next && onChange(next.value)}><Icon name="chevron" size={16} /></button>
    </div>
    <span className="stepper-dots" aria-hidden="true">{options.map((option, position) => <i key={option.value} className={position === index ? 'is-on' : ''} />)}</span>
  </div>;
}

/** The setup page: pick a rule set, an opponent level and a table, then deal. */
export function Lobby({ pixelMode, family, onFamily, modeId, onMode, difficulty, onDifficulty, matchLength, onMatchLength, exchangeThree, onExchangeThree, sichuanOptions, onSichuanOptions, autoExchangeThree, onAutoExchangeThree, theme, onOpenThemes, saved, onResume, onStart, disabled }: {
  pixelMode: boolean;
  family: string; onFamily: (family: string) => void;
  modeId: ModeId; onMode: (id: ModeId) => void;
  difficulty: Difficulty; onDifficulty: (difficulty: Difficulty) => void;
  matchLength: MatchLength; onMatchLength: (length: MatchLength) => void;
  exchangeThree: boolean; onExchangeThree: (enabled: boolean) => void;
  sichuanOptions: SichuanOptions; onSichuanOptions: (options: SichuanOptions) => void;
  autoExchangeThree: boolean; onAutoExchangeThree: (enabled: boolean) => void;
  theme: TableTheme; onOpenThemes: () => void;
  saved: SavedGame | null; onResume: () => void;
  onStart: () => void; disabled: boolean;
}) {
  const hintProps = useHintProps();
  const selectedMode = getMode(modeId);
  const isJapanese = japanese(modeId);
  const isSichuan = modeId.startsWith('sichuan');
  const modes = MODES.filter(mode => family === '全部' || mode.family === family);
  const playable = MODES.filter(mode => mode.status === 'playable').length;
  const lengthValue = isJapanese ? matchLength : matchLength === 'endless' ? 'endless' : 'east';
  const modeDescription = [selectedMode.description, ...(isSichuan ? sichuanRuleSummary(sichuanOptions).slice(0, 1) : [])].join(' · ');
  const difficultyLabel = DIFFICULTIES.find(item => item.id === difficulty)?.label ?? '';
  const lengthLabel = isJapanese ? LENGTH_LABELS[matchLength] ?? '东风战' : matchLength === 'endless' ? '无限模式' : '标准对局';

  const modeCards = modes.map(mode => <button key={mode.id} type="button" disabled={mode.status !== 'playable'} className={`mode-card ${modeId === mode.id ? 'selected' : ''}`} aria-pressed={modeId === mode.id} onClick={() => onMode(mode.id)} {...hintProps(`${mode.description} · ${mode.ruleVersion}`)}>
    <span className="mode-mark" aria-hidden="true">{mode.shortName.slice(0, 1)}</span>
    <span><strong>{mode.name}</strong><small>{mode.status === 'playable' ? `${mode.players} 人 · ${mode.handSize} 张` : '制作中'}</small></span>
    {modeId === mode.id && <i aria-hidden="true" />}
  </button>);
  const difficultyButtons = DIFFICULTIES.map(item => <button key={item.id} type="button" aria-pressed={difficulty === item.id} className={difficulty === item.id ? 'selected' : ''} onClick={() => onDifficulty(item.id)}><span>{item.label}</span></button>);
  const lengthOptions = isJapanese ? <><option value="single">单局练习</option><option value="east">东风战</option><option value="hanchan">东南半庄</option></> : <option value="east">标准对局</option>;
  const startButton = <button type="button" className="btn btn-primary btn-lg start-button" onClick={onStart} disabled={disabled || selectedMode.status !== 'playable'}>开始 · {selectedMode.name}<Icon name="arrow" size={20} /></button>;
  const resumeButton = saved && <button type="button" className="resume-button" onClick={onResume}>继续上次对局<span>{getMode(saved.mode ?? 'riichi').name} · 自动存档</span></button>;

  // Classic play opens on a title screen: the table waits on the right, the rule sets
  // stand in a rack like a dealt hand, and one paper strip at the bottom deals the game.
  if (!pixelMode) {
    const rackTiles = modes.map(mode => <button key={mode.id} type="button" disabled={mode.status !== 'playable'} className={`rack-tile ${modeId === mode.id ? 'is-selected' : ''} ${mode.status === 'playable' ? '' : 'is-face-down'}`} aria-pressed={modeId === mode.id} onClick={() => onMode(mode.id)} {...hintProps(`${mode.description} · ${mode.ruleVersion}`)}>
      <span className="rack-tile-face" aria-hidden="true">{mode.shortName.slice(0, 1)}</span>
      <span className="rack-tile-name">{mode.name}</span>
      <span className="rack-tile-meta">{mode.status === 'playable' ? `${mode.players} 人 · ${mode.handSize} 张` : '制作中'}</span>
    </button>);
    const difficultySteps = DIFFICULTIES.map(item => ({ value: item.id, label: item.label }));
    const lengthSteps = (isJapanese ? ['single', 'east', 'hanchan', 'endless'] : ['east', 'endless']).map(value => ({ value: value as MatchLength, label: value === 'east' && !isJapanese ? '标准对局' : LENGTH_LABELS[value] }));
    return <div className="lobby-screen">
      <div className="lobby-main">
        <header className="lobby-title">
          <p className="lobby-eyebrow">离线单机 · 3D 麻将馆</p>
          <h1>好牌，<em>慢慢打。</em></h1>
        </header>
        <section className="lobby-rack" aria-label="选择玩法">
          <div className="rack-head">
            <span className="rack-title">玩法</span>
            <div className="rack-tabs" role="group" aria-label="玩法分类">{FAMILIES.map(item => <button key={item} type="button" aria-pressed={family === item} onClick={() => onFamily(item)}>{item}</button>)}</div>
          </div>
          <div className="rack-tiles" role="group" aria-label="麻将玩法">{rackTiles}</div>
          <p className="mode-description">{modeDescription}<span className="sr-only"> · 已开放 {playable} 种玩法</span></p>
        </section>
      </div>
      <footer className="deal-bar" aria-label="开局设置">
        <Stepper label="电脑难度" value={difficulty} options={difficultySteps} onChange={onDifficulty} />
        <Stepper label="对局长度" value={lengthValue} options={lengthSteps} onChange={onMatchLength} />
        {isSichuan && <SichuanRules value={sichuanOptions} onChange={onSichuanOptions} />}
        {isSichuan && <label className="deal-check"><input type="checkbox" checked={exchangeThree} onChange={event => onExchangeThree(event.target.checked)} />开启换三张</label>}
        {isSichuan && exchangeThree && <label className="deal-check">托管换牌
          <select className="select" aria-label="开局换三张托管方式" value={autoExchangeThree ? 'auto' : 'manual'} onChange={event => onAutoExchangeThree(event.target.value === 'auto')}><option value="manual">每局由我确认</option><option value="auto">自动换牌</option></select>
        </label>}
        <button type="button" className="btn btn-quiet btn-sm deal-theme" onClick={onOpenThemes}><span className="theme-dot" style={{ background: theme.felt } as CSSProperties} />{theme.name}<Icon name="palette" size={15} /></button>
        <div className="deal-cta">{resumeButton}{startButton}</div>
      </footer>
    </div>;
  }

  return <div className="lobby-overlay">
    <div className="lobby-card lobby-config">
      <header className="lobby-head">
        <div className="pixel-kicker"><i aria-hidden="true" />像素牌桌 <span>/</span> PIXEL EDITION</div>
        <p className="lobby-eyebrow">离线单机 · 3D 麻将馆</p>
        <h1>好牌，<em>慢慢打。</em></h1>
      </header>

      <div className="lobby-body">
        <section className="lobby-section" aria-label="选择玩法">
          <div className="config-label">
            <span>选择玩法</span>
            <Segmented label="玩法分类" className="family-tabs" value={family} options={FAMILIES.map(item => ({ value: item, label: item }))} onChange={onFamily} />
          </div>
          <div className="mode-grid" role="group" aria-label="麻将玩法">{modeCards}</div>
          <p className="mode-description">{modeDescription}<span className="sr-only"> · 已开放 {playable} 种玩法</span></p>
        </section>

        <section className="lobby-section" aria-label="电脑难度">
          <div className="config-label"><span>电脑难度</span></div>
          <div className="difficulty-options" role="group" aria-label="电脑难度">{difficultyButtons}</div>
        </section>

        <section className="lobby-section" aria-label="对局选项">
          <div className="lobby-options">
            <label>对局长度
              <select aria-label="对局长度" value={lengthValue} onChange={event => onMatchLength(event.target.value as MatchLength)}>
                {lengthOptions}
                <option value="endless">无限模式</option>
              </select>
            </label>
            {isSichuan && <label className="exchange-toggle"><input type="checkbox" checked={exchangeThree} onChange={event => onExchangeThree(event.target.checked)} />开启换三张</label>}
            <button type="button" className="btn btn-quiet btn-sm" onClick={onOpenThemes}><span className="theme-dot" style={{ background: theme.felt } as CSSProperties} />{theme.name}<Icon name="palette" size={15} /></button>
          </div>
          {isSichuan && <SichuanRules value={sichuanOptions} onChange={onSichuanOptions} />}
          {isSichuan && exchangeThree && <label className="exchange-policy-lobby"><span>托管换牌</span>
            <select aria-label="开局换三张托管方式" value={autoExchangeThree ? 'auto' : 'manual'} onChange={event => onAutoExchangeThree(event.target.value === 'auto')}><option value="manual">每局由我确认</option><option value="auto">自动换牌</option></select>
          </label>}
        </section>
      </div>

      <div className="lobby-cta">
        {startButton}
        {resumeButton}
      </div>
    </div>
    <div className="lobby-stamp" aria-hidden="true"><span>{theme.name.slice(0, 1)}</span><span>{theme.name.slice(1, 2)}</span><small>{theme.name.slice(2)}</small></div>
  </div>;
}
