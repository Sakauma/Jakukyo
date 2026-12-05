import type { ReactNode } from 'react';
import { Icon } from '../Icon';
import { Field, GroupTitle, Switch, VolumeSlider } from '../controls';
import { PanelDialog } from './PanelDialog';
import { PixelModeCard, ThemePicker } from './ThemesPanel';
import { QuickControlButtons } from '../PlayDock';
import { DIFFICULTIES } from '../../game/ai/types';
import type { QuickControls } from '../../game/types';
import type { ThemeId } from '../../table/themes';

export interface SettingsPanelProps {
  onClose: () => void;
  // table
  autoPlayDifficultyValue: string; onAutoPlayDifficulty: (value: string) => void; tableDifficulty: string;
  exchangeThreeEnabled: boolean; autoExchangeThree: boolean; onAutoExchangeThree: (value: boolean) => void;
  quickControls: QuickControls; onQuickControls: (change: Partial<QuickControls>) => void;
  riichiHints: boolean; onRiichiHints: (value: boolean) => void;
  autoSort: boolean; onAutoSort: (value: boolean) => void;
  speed: number; onSpeed: (value: number) => void;
  // sound
  sound: boolean; onSound: (value: boolean) => void;
  masterVolume: number; onMasterVolume: (value: number) => void;
  effectsVolume: number; onEffectsVolume: (value: number) => void;
  ambienceVolume: number; onAmbienceVolume: (value: number) => void;
  bgm: boolean; onBgm: (value: boolean) => void;
  musicVolume: number; onMusicVolume: (value: number) => void;
  onPreviewSound: () => void;
  // look
  pixelMode: boolean; onTogglePixelMode: () => void;
  winEffects: boolean; onWinEffects: (value: boolean) => void; onPreviewWinEffect: () => void;
  themeId: ThemeId; onTheme: (id: ThemeId) => void;
  // data
  backup: ReactNode;
  seed: string; onSeed: (value: string) => void;
  inGame: boolean; onExportReplay: () => void; onLeave: () => void;
}

const speedOptions = [
  { value: 250, label: '利落 · 0.25 秒' },
  { value: 650, label: '舒适 · 0.65 秒' },
  { value: 1100, label: '从容 · 1.1 秒' },
];

export function SettingsPanel(props: SettingsPanelProps) {
  const { onClose } = props;
  const muted = !props.sound;
  return <PanelDialog title="按你的节奏" eyebrow="设置" onClose={onClose}>
    <section className="field-group">
      <GroupTitle>对局</GroupTitle>
      <Field as="label" label="托管等级" description="托管时用哪一档电脑替你打"><select className="select" aria-label="设置托管等级" value={props.autoPlayDifficultyValue} onChange={event => props.onAutoPlayDifficulty(event.target.value)}><option value="match">跟随电脑 · {props.tableDifficulty}</option>{DIFFICULTIES.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</select></Field>
      {props.exchangeThreeEnabled && <Field as="label" label="托管时换三张"><select className="select" aria-label="设置换三张托管方式" value={props.autoExchangeThree ? 'auto' : 'manual'} onChange={event => props.onAutoExchangeThree(event.target.value === 'auto')}><option value="manual">每局由我确认</option><option value="auto">自动换牌</option></select></Field>}
      <Field label="快捷操作" description="让常见的确认自动完成"><QuickControlButtons value={props.quickControls} onChange={props.onQuickControls} settings /></Field>
      <Field label="听牌辅助" description="在牌桌右上角显示听张与向听"><Switch checked={props.riichiHints} onChange={props.onRiichiHints} label="设置听牌辅助" /></Field>
      <Field label="自动理牌" description="摸到牌后按花色自动排好"><Switch checked={props.autoSort} onChange={props.onAutoSort} label="设置自动理牌" /></Field>
      <Field as="label" label="电脑出牌节奏"><select className="select" aria-label="电脑出牌节奏" value={props.speed} onChange={event => props.onSpeed(Number(event.target.value))}>{speedOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select></Field>
    </section>

    <section className="field-group">
      <GroupTitle>声音</GroupTitle>
      <Field label="声音总开关"><Switch checked={props.sound} onChange={props.onSound} label="声音总开关" /></Field>
      <div className="audio-controls">
        <VolumeSlider label="总音量" value={props.masterVolume} onChange={props.onMasterVolume} disabled={muted} />
        <VolumeSlider label="动作音量" value={props.effectsVolume} onChange={props.onEffectsVolume} disabled={muted} />
        <VolumeSlider label="环境音量" value={props.ambienceVolume} onChange={props.onAmbienceVolume} disabled={muted} />
        <div className="audio-controls-footer"><small>动作音量管出牌与鸣牌，环境音量管牌桌底噪。</small><button type="button" className="btn btn-quiet btn-sm" disabled={muted || props.masterVolume === 0 || props.effectsVolume === 0} onClick={props.onPreviewSound}>试听牌声</button></div>
      </div>
      <Field label="背景音乐"><Switch checked={props.bgm} onChange={props.onBgm} label="背景音乐" /></Field>
      <div className="music-volume"><VolumeSlider label="音乐音量" value={props.musicVolume} onChange={props.onMusicVolume} disabled={muted || !props.bgm} /></div>
    </section>

    <section className="field-group">
      <GroupTitle>画面</GroupTitle>
      <PixelModeCard active={props.pixelMode} themeId={props.themeId} onToggle={props.onTogglePixelMode} />
      <Field label="和牌特效" description="和牌时的全屏演出与提示">
        <span className="effect-setting-actions"><button type="button" className="btn btn-quiet btn-sm" disabled={!props.winEffects} onClick={props.onPreviewWinEffect}>预览特效</button><Switch checked={props.winEffects} onChange={props.onWinEffects} label="和牌特效" /></span>
      </Field>
      <div className="settings-theme"><GroupTitle>牌桌主题</GroupTitle><ThemePicker value={props.themeId} pixel={props.pixelMode} onChange={props.onTheme} /></div>
    </section>

    <section className="field-group">
      <GroupTitle>数据</GroupTitle>
      {props.backup}
      <label className="seed-field"><strong>下一场的随机种子</strong><small>留空则使用新的牌山。相同的种子与操作会得到同一局。</small><input className="input" value={props.seed} onChange={event => props.onSeed(event.target.value)} placeholder="留空使用新牌山" maxLength={80} /></label>
      {props.inGame && <div className="settings-bottom">
        <button type="button" className="btn btn-quiet btn-sm" onClick={props.onExportReplay}><Icon name="download" size={15} />导出牌谱</button>
        <button type="button" className="btn btn-quiet btn-sm" onClick={props.onLeave}><Icon name="home" size={15} />保存并返回大厅</button>
      </div>}
    </section>
  </PanelDialog>;
}
