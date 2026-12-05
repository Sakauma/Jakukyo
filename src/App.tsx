import { GameHints, PixelHintLayer, classicHint, pixelHint } from './presentation/PixelHints';
import { Component, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';
import MahjongTable from './table/MahjongTable';
import { tileName } from './table/tileTextures';
import { getTheme, tableSeat, themeVariables } from './table/themes';
import type { ThemeId } from './table/themes';
import { createHandOrderController } from './table/handOrder';
import type { DiscardIntent } from './presentation/handInteraction';
import { PixelHandRack } from './table/PixelHandRack';
import { RiverOverview } from './table/RiverOverview';
import { TableRiverField } from './table/TableRiverField';
import { DesktopPlayMenu } from './table/DesktopPlayMenu';
import { DesktopRiverWing, useDesktopPlaySpace, useDesktopRiverSpace } from './table/DesktopRivers';
import { TableActionNotes } from './presentation/PrintTurn';
import { createGameSession } from './game/runtime';
import { getMode } from './game/catalog';
import { getProfile } from './game/variants/rules';
import { normalizeSichuanOptions, sichuanRuleSummary } from './game/variants/sichuan';
import { DIFFICULTIES, validDifficulty } from './game/ai/types';
import type { Difficulty } from './game/ai/types';
import type { ConfirmedWinEvent, GameSessionAPI, HandTile, LegalAction, ModeId, QuickControls, SavedGame, SessionOptions, SichuanOptions } from './game/types';
import { getWinEffect } from './effects/winEffects';
import type { WinEffect } from './effects/winEffects';
import { WinCelebration, useReducedMotion } from './effects/WinCelebration';
import { createTableAudio, DEFAULT_AUDIO_PREFERENCES } from './audio';
import { WinFeedback } from './effects/WinFeedback';
import { RoundSettlement } from './settlement/RoundSettlement';
import { RiichiAssistPanel } from './assist-ui/RiichiAssistPanel';
import { RegionalAssistPanel } from './assist-ui/RegionalAssistPanel';
import { useRonFeedback } from './assist-ui/ResponseFeedback';
import { DiscardFeedback } from './assist-ui/DiscardFeedback';
import { getRiverMatches, resolveRiverSelection, riverSelectionScope } from './presentation/riverMatches';
import { displayScoringText } from './presentation/scoringText';
import { useRoundPresentation } from './presentation/roundPresentation';
import { useActionPacing } from './presentation/actionPacing';
import { DEFAULT_QUICK_CONTROLS, updateQuickControls } from './game/quickControls';
import { beginRecord, observeRecord, flushRecords } from './records/store';
import { ReplayLibrary } from './replay-ui/ReplayLibrary';
import { ExperienceDialog } from './experience-ui/ExperienceDialog';
import { HelpCenter, type HelpLessonId } from './experience-ui/HelpCenter';
import { StatsPanel } from './experience-ui/StatsPanel';
import { DataBackupControls, DataRecoveryDialog } from './experience-ui/DataBackupControls';
import { Icon } from './ui/Icon';
import { TopBar, ClassicNav } from './ui/TopBar';
import { Rail, type RailTarget } from './ui/Rail';
import { Lobby } from './ui/Lobby';
import { DoraChip, RoundChip, SeatPlate, TableCaption, TableTools } from './ui/TableHud';
import { PlayDock } from './ui/PlayDock';
import { RulesPanel } from './ui/panels/RulesPanel';
import { SettingsPanel } from './ui/panels/SettingsPanel';
import { ThemesPanel } from './ui/panels/ThemesPanel';
import { LogPanel } from './ui/panels/LogPanel';

const SAVE_KEY = 'jakukyo.saved.v1';
const PREF_KEY = 'jakukyo.preferences.v2';
const emptySubscribe = () => () => {};
const emptySnapshot = () => null;
const japanese = (mode: string) => mode === 'riichi' || mode === 'sanma';

class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <div className="webgl-fallback"><strong>3D 牌桌暂时无法启动</strong><p>请启用浏览器的硬件加速，再使用新版 Edge 或 Chrome 打开。</p></div> : this.props.children; }
}

interface Preferences { pixelMode?: boolean; desktopReadView?: boolean; speed?: number; sound?: boolean; bgm?: boolean; musicVolume?: number; autoSort?: boolean; riichiHints?: boolean; quickControls?: Partial<QuickControls>; autoPlayDifficulty?: Difficulty; autoPlayMatchDifficulty?: boolean; autoExchangeThree?: boolean; masterVolume?: number; effectsVolume?: number; ambienceVolume?: number; winEffects?: boolean; mode?: ModeId; difficulty?: Difficulty; theme?: ThemeId; matchLength?: SessionOptions['matchLength']; exchangeThree?: boolean; sichuan?: Partial<SichuanOptions> }
function readPrefs(): Preferences { try { return JSON.parse(localStorage.getItem(PREF_KEY) ?? localStorage.getItem('jakukyo.preferences.v1') ?? '{}'); } catch { return {}; } }
function readSave(): SavedGame | null { try { const value = localStorage.getItem(SAVE_KEY); return value ? JSON.parse(value) : null; } catch { return null; } }
function volume(value: number | undefined, fallback: number) { return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : fallback; }

export default function App() {
  const [session, setSession] = useState<GameSessionAPI | null>(null);
  const snapshot = useSyncExternalStore(session?.subscribe ?? emptySubscribe, session?.getSnapshot ?? emptySnapshot, emptySnapshot);
  const [saved, setSaved] = useState<SavedGame | null>(readSave);
  const [modeId, setModeId] = useState<ModeId>(() => getMode(readPrefs().mode).id);
  const [difficulty, setDifficulty] = useState<Difficulty>(() => validDifficulty(readPrefs().difficulty) ? readPrefs().difficulty! : 'standard');
  const [autoPlayDifficulty, setAutoPlayDifficulty] = useState<Difficulty>(() => validDifficulty(readPrefs().autoPlayDifficulty) ? readPrefs().autoPlayDifficulty! : 'expert');
  const [autoPlayMatchDifficulty, setAutoPlayMatchDifficulty] = useState(() => readPrefs().autoPlayMatchDifficulty !== false);
  const [autoExchangeThree, setAutoExchangeThree] = useState(() => readPrefs().autoExchangeThree === true);
  const [themeId, setThemeId] = useState<ThemeId>(() => getTheme(readPrefs().theme).id);
  const [pixelMode, setPixelMode] = useState(() => readPrefs().pixelMode === true);
  // The former desktopRivers=true was written even without user input. Do not
  // interpret that legacy default as a request for the new reading workspace.
  const [desktopReadView, setDesktopReadView] = useState(() => readPrefs().desktopReadView === true);
  const [deskMenu, setDeskMenu] = useState(false);
  const desktopViewport = useDesktopPlaySpace();
  const desktopSpace = useDesktopRiverSpace();
  const hintProps = pixelMode ? pixelHint : classicHint;
  const [matchLength, setMatchLength] = useState<NonNullable<SessionOptions['matchLength']>>(() => readPrefs().matchLength ?? 'hanchan');
  const [exchangeThree, setExchangeThree] = useState(() => readPrefs().exchangeThree ?? false);
  const [sichuanOptions, setSichuanOptions] = useState<SichuanOptions>(() => ({ ...normalizeSichuanOptions(readPrefs().sichuan, 2), version: 2 }));
  const [family, setFamily] = useState('全部');
  const [handSelection, setHandSelection] = useState<{ id: string; scope: string } | null>(null);
  const [discardIntent, setDiscardIntent] = useState<DiscardIntent | null>(null);
  const discardSequence = useRef(0);
  const highlightedTile = resolveRiverSelection(snapshot, handSelection?.id ?? null, handSelection?.scope ?? null);
  const selectedId = highlightedTile ? handSelection?.id ?? null : null;
  const riverMatches = getRiverMatches(snapshot?.players ?? [], highlightedTile, snapshot ?? undefined);
  const [riichiMode, setRiichiMode] = useState(false);
  const [panel, setPanel] = useState<'rules' | 'settings' | 'log' | 'themes' | null>(null);
  const [experiencePanel, setExperiencePanel] = useState<'library' | 'stats' | 'help' | null>(null);
  const [helpLesson, setHelpLesson] = useState<HelpLessonId>('controls');
  const [view, setView] = useState<'perspective' | 'overhead'>('perspective');
  const [speed, setSpeed] = useState(() => readPrefs().speed ?? 650);
  const [sound, setSound] = useState(() => readPrefs().sound ?? true);
  const [bgm, setBgm] = useState(() => readPrefs().bgm ?? DEFAULT_AUDIO_PREFERENCES.bgm);
  const [musicVolume, setMusicVolume] = useState(() => volume(readPrefs().musicVolume, DEFAULT_AUDIO_PREFERENCES.music));
  const [autoSort, setAutoSort] = useState(() => readPrefs().autoSort ?? true);
  const [riichiHints, setRiichiHints] = useState(() => readPrefs().riichiHints ?? true);
  const [quickPreferences, setQuickPreferences] = useState<QuickControls>(() => updateQuickControls({ ...DEFAULT_QUICK_CONTROLS }, readPrefs().quickControls));
  const [handOrder] = useState(createHandOrderController);
  const [, refreshHandOrder] = useState(0);
  const [showRivers, setShowRivers] = useState<boolean | { seat: number }>(false);
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [masterVolume, setMasterVolume] = useState(() => volume(readPrefs().masterVolume, DEFAULT_AUDIO_PREFERENCES.master));
  const [effectsVolume, setEffectsVolume] = useState(() => volume(readPrefs().effectsVolume, DEFAULT_AUDIO_PREFERENCES.effects));
  const [ambienceVolume, setAmbienceVolume] = useState(() => volume(readPrefs().ambienceVolume, DEFAULT_AUDIO_PREFERENCES.ambience));
  const [winEffects, setWinEffects] = useState(() => readPrefs().winEffects ?? true);
  const [celebration, setCelebration] = useState<WinEffect | null>(null);
  const [feedbackEvent, setFeedbackEvent] = useState<ConfirmedWinEvent | null>(null);
  const reducedMotion = useReducedMotion();
  const seenWins = useRef(new Set<string>());
  const [seed, setSeed] = useState('');
  const [notice, setNotice] = useState('');
  const [recoveryBackup, setRecoveryBackup] = useState<string | null>(null);
  const [unsavedNext, setUnsavedNext] = useState<LegalAction | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const roundPresentation = useRoundPresentation(session, snapshot, reducedMotion || webglFailed);
  useActionPacing(session, snapshot, reducedMotion || webglFailed, roundPresentation.busy);
  const sessionRef = useRef<GameSessionAPI | null>(null);
  const recordIdRef = useRef<string | null>(null);
  const recordTransitionRef = useRef(false);
  const restoringRef = useRef(false);
  const audioRef = useRef<ReturnType<typeof createTableAudio> | null>(null);
  const theme = getTheme(themeId, pixelMode);
  const selectedMode = getMode(modeId);
  const activeMode = getMode(snapshot?.mode ?? modeId);
  const activeDifficulty = DIFFICULTIES.find(item => item.id === (snapshot?.difficulty ?? difficulty)) ?? DIFFICULTIES[1];
  const activeAutoPlayMatchDifficulty = snapshot?.autoPlayMatchDifficulty ?? autoPlayMatchDifficulty;
  const activeAutoPlayDifficulty = snapshot?.autoPlayDifficulty ?? (autoPlayMatchDifficulty ? difficulty : autoPlayDifficulty);
  const autoPlayDifficultyValue = activeAutoPlayMatchDifficulty ? 'match' : activeAutoPlayDifficulty;
  const activeAutoExchangeThree = snapshot?.autoExchangeThree ?? autoExchangeThree;
  const exchangeThreeEnabled = activeMode.id.startsWith('sichuan') && exchangeThree;
  const isSichuan = activeMode.id.startsWith('sichuan');
  const isJapanese = japanese(activeMode.id);
  const activeSichuanOptions = snapshot ? normalizeSichuanOptions(snapshot.sichuanOptions, 1) : sichuanOptions;
  const activeRuleVersion = isSichuan ? activeSichuanOptions.version === 1 ? '旧版川麻计番 v1' : '川麻扩展计番 v2' : activeMode.ruleVersion;
  const ruleNotes = snapshot?.ruleSummary ?? (isJapanese ? [activeMode.description, '一番起和；宝牌本身不构成役。', '立直需要门清听牌并支付 1,000 点；振听时不能荣和。'] : [...getProfile(activeMode.id).summary, ...(isSichuan ? sichuanRuleSummary(activeSichuanOptions) : [])]);
  const unit = snapshot?.scoreUnit ?? '点';
  const scoringPlayers = snapshot?.players.map(player => player.name) ?? [];

  useEffect(() => () => { flushRecords(); sessionRef.current?.dispose(); }, []);
  useEffect(() => {
    // Warm the face while the switch is in view, not on every classic startup.
    if (panel === 'settings' && !pixelMode) void document.fonts.load('16px "Jakukyo Pixel"').catch(() => {});
  }, [panel, pixelMode]);
  useEffect(() => {
    const media = window.matchMedia('(orientation: landscape) and (max-height: 500px) and (max-width: 1100px)');
    const closeOnExit = () => { if (!media.matches) setMobileToolsOpen(false); };
    media.addEventListener('change', closeOnExit);
    return () => media.removeEventListener('change', closeOnExit);
  }, []);
  useEffect(() => {
    const audio = createTableAudio({ sound, bgm, music: musicVolume, master: masterVolume, effects: effectsVolume, ambience: ambienceVolume, theme: themeId }); audioRef.current = audio;
    return () => { audio.dispose(); if (audioRef.current === audio) audioRef.current = null; };
  }, []);
  useEffect(() => { audioRef.current?.setPreferences({ sound, bgm, music: musicVolume, master: masterVolume, effects: effectsVolume, ambience: ambienceVolume, theme: themeId }); }, [sound, bgm, musicVolume, masterVolume, effectsVolume, ambienceVolume, themeId]);
  useEffect(() => { audioRef.current?.sync(snapshot, { reducedMotion, presentation: roundPresentation.phase, style: pixelMode ? 'pixel' : 'classic' }); }, [snapshot?.revision, session, reducedMotion, pixelMode, roundPresentation.phase?.id]);
  const preferenceJson = JSON.stringify({ pixelMode, desktopReadView, speed, sound, bgm, musicVolume, autoSort, riichiHints, quickControls: quickPreferences, autoPlayDifficulty, autoPlayMatchDifficulty, autoExchangeThree, masterVolume, effectsVolume, ambienceVolume, winEffects, mode: modeId, difficulty, theme: themeId, matchLength, exchangeThree, sichuan: sichuanOptions });
  useEffect(() => {
    if (restoringRef.current) return;
    try { localStorage.setItem(PREF_KEY, preferenceJson); } catch { /* A private browser can still play. */ }
  }, [preferenceJson]);
  useEffect(() => { seenWins.current.clear(); setCelebration(null); setFeedbackEvent(null); }, [session]);
  useEffect(() => {
    if (!discardIntent) return;
    const timeout = setTimeout(() => setDiscardIntent(null), 650);
    return () => clearTimeout(timeout);
  }, [discardIntent]);
  useEffect(() => {
    if (!snapshot?.latestWin || seenWins.current.has(snapshot.latestWin.id)) return;
    seenWins.current.add(snapshot.latestWin.id);
    const effect = getWinEffect(snapshot);
    if (winEffects && effect && !snapshot.latestWin.continuing) { setFeedbackEvent(null); setCelebration(effect); }
    else { setCelebration(null); setFeedbackEvent(snapshot.latestWin); }
  }, [snapshot?.latestWin?.id, winEffects, session]);
  useEffect(() => { session?.setSpeed(speed); }, [speed, session]);
  useEffect(() => {
    if (!session || !snapshot) return;
    const timeout = setTimeout(() => { if (restoringRef.current || sessionRef.current !== session || session.getSnapshot() !== snapshot) return; try { const data = session.getSavedGame(); localStorage.setItem(SAVE_KEY, JSON.stringify(data)); setSaved(data); } catch { setNotice('本地存档不可用，当前对局仍可继续。'); } }, 100);
    return () => clearTimeout(timeout);
  }, [snapshot?.revision, session]);
  useEffect(() => {
    if (restoringRef.current || !session || !snapshot || !recordIdRef.current || recordTransitionRef.current || sessionRef.current !== session || session.getSnapshot() !== snapshot) return;
    try { observeRecord(recordIdRef.current, session.getSavedGame(), snapshot); }
    catch { setNotice('本地牌谱暂时无法保存，当前对局仍可继续。'); }
  }, [snapshot?.revision, session]);
  useEffect(() => {
    if (!snapshot) return;
    if (handSelection && !highlightedTile) setHandSelection(null);
    if (!snapshot.actions.some(action => action.type === 'riichi')) setRiichiMode(false);
  }, [snapshot?.revision, handSelection, highlightedTile]);
  useEffect(() => { if (notice) { /* toast only */ } if (panel === 'log') { /* drawer scrolls to newest */ } }, [notice, panel, snapshot?.log.length]);
  useEffect(() => { if (!notice) return; const timeout = setTimeout(() => setNotice(''), 4500); return () => clearTimeout(timeout); }, [notice]);

  function clickSound() { audioRef.current?.select(); }
  function setSelectedId(id: string | null) {
    setHandSelection(id && snapshot ? { id, scope: riverSelectionScope(snapshot) } : null);
  }
  function changeQuickControls(change: Partial<QuickControls>) {
    const next = updateQuickControls(quickPreferences, change);
    setQuickPreferences(next);
    sessionRef.current?.setQuickControls(next);
  }
  function changeAutoPlayDifficulty(value: string) {
    if (value === 'match') {
      setAutoPlayMatchDifficulty(true);
      sessionRef.current?.setAutoPlayMatchDifficulty(true);
      return;
    }
    if (!validDifficulty(value)) return;
    setAutoPlayDifficulty(value);
    setAutoPlayMatchDifficulty(false);
    sessionRef.current?.setAutoPlayDifficulty(value);
  }
  function changeAutoExchangeThree(value: boolean) {
    setAutoExchangeThree(value);
    sessionRef.current?.setAutoExchangeThree(value);
  }
  function openExperience(value: 'library' | 'stats' | 'help', helpTarget: HelpLessonId = 'controls') {
    if (value === 'library' && session) returnLobby();
    if (value === 'help') setHelpLesson(helpTarget);
    flushRecords(); setPanel(null); setShowRivers(false); setMobileNavOpen(false); setExperiencePanel(value);
  }

  function togglePanel(name: 'rules' | 'settings' | 'themes') {
    setMobileNavOpen(false); setShowRivers(false);
    if (panel === name) { setPanel(null); return; }
    if (experiencePanel) { flushRecords(); setExperiencePanel(null); }
    setPanel(name);
  }

  function startGame(resume = false, afterCollect = false) {
    if (roundPresentation.busy && !afterCollect) return;
    if (!resume && !afterCollect && snapshot && snapshot.status !== 'playing' && roundPresentation.collect(() => startGame(false, true))) return;
    try {
      const startingMode = resume && saved ? saved.mode ?? 'riichi' : modeId;
      const startingAutoPlayDifficulty = resume && saved && validDifficulty(saved.autoPlayDifficulty) ? saved.autoPlayDifficulty : autoPlayDifficulty;
      const startingAutoPlayMatchDifficulty = resume && saved ? saved.autoPlayMatchDifficulty ?? autoPlayMatchDifficulty : autoPlayMatchDifficulty;
      const startingAutoExchangeThree = resume && saved && typeof saved.autoExchangeThree === 'boolean' ? saved.autoExchangeThree : autoExchangeThree;
      const startingExchangeThree = resume && saved && startingMode.startsWith('sichuan') ? saved.variantOptions?.exchangeThree === true : exchangeThree;
      if (getMode(startingMode).status !== 'playable') { setNotice('这套规则仍在制作中，请先选择已开放的玩法。'); return; }
      const startingLength = resume && saved ? saved.matchLength : (japanese(startingMode) || matchLength === 'endless' ? matchLength : 'east');
      const startingVariants = resume && saved ? saved.variantOptions : { exchangeThree: startingExchangeThree, ...(startingMode.startsWith('sichuan') ? { sichuan: { ...sichuanOptions, version: 2 as const } } : {}) };
      const options: SessionOptions = { mode: startingMode, difficulty: resume && saved ? saved.difficulty ?? 'standard' : difficulty, seed: seed.trim() || undefined, speed, matchLength: startingLength, variantOptions: startingVariants, quickControls: quickPreferences, autoPlayDifficulty: startingAutoPlayDifficulty, autoPlayMatchDifficulty: startingAutoPlayMatchDifficulty, autoExchangeThree: startingAutoExchangeThree };
      const next = createGameSession(options);
      if (resume && saved && !next.loadSavedGame(saved)) { next.dispose(); setNotice('此存档与当前规则或 AI 版本不兼容，请重新开局。'); return; }
      next.setQuickControls(quickPreferences);
      next.setAutoPlayDifficulty(startingAutoPlayDifficulty); setAutoPlayDifficulty(startingAutoPlayDifficulty);
      next.setAutoPlayMatchDifficulty(startingAutoPlayMatchDifficulty); setAutoPlayMatchDifficulty(startingAutoPlayMatchDifficulty);
      next.setAutoExchangeThree(startingAutoExchangeThree); setAutoExchangeThree(startingAutoExchangeThree); setExchangeThree(startingExchangeThree);
      flushRecords(); sessionRef.current?.dispose(); handOrder.reset(); sessionRef.current = next;
      if (!resume) roundPresentation.deal(next);
      setSession(next); setModeId(startingMode);
      try { recordIdRef.current = beginRecord(next.getSavedGame(), { resume }); observeRecord(recordIdRef.current, next.getSavedGame(), next.getSnapshot()); }
      catch { recordIdRef.current = null; setNotice('本地牌谱暂时无法保存，当前对局仍可继续。'); }
      setSelectedId(null); setRiichiMode(false); setDiscardIntent(null); setCelebration(null); setFeedbackEvent(null); setShowRivers(false); setMobileToolsOpen(false); setMobileNavOpen(false); setPanel(null); setUnsavedNext(null);
      setExperiencePanel(null);
      void audioRef.current?.unlock();
    } catch (error) { roundPresentation.cancel(); setNotice(error instanceof Error ? error.message : '对局暂时无法启动。'); }
  }

  function returnLobby() {
    roundPresentation.cancel();
    if (session && recordIdRef.current) { try { observeRecord(recordIdRef.current, session.getSavedGame(), session.getSnapshot()); } catch { /* The record store reports persistent failures separately. */ } }
    flushRecords(); recordIdRef.current = null;
    if (session) { try { const data = session.getSavedGame(); localStorage.setItem(SAVE_KEY, JSON.stringify(data)); setSaved(data); } catch { /* See save notice. */ } session.dispose(); }
    handOrder.reset(); sessionRef.current = null; setSession(null); setPanel(null); setSelectedId(null); setRiichiMode(false); setDiscardIntent(null); setCelebration(null); setFeedbackEvent(null); setShowRivers(false); setMobileToolsOpen(false); setMobileNavOpen(false); setUnsavedNext(null);
    setExperiencePanel(null);
  }
  function leaveTable() {
    if (roundPresentation.busy) return;
    if (!roundPresentation.collect(returnLobby)) returnLobby();
  }
  function dispatch(action: LegalAction, continueWithoutSaving = false, afterCollect = false): boolean {
    if (roundPresentation.busy && !afterCollect) return false;
    const active = sessionRef.current;
    if (!active || active !== session) return false;
    const current = active.getSnapshot();
    const legal = current.actions.find(candidate => candidate.id === action.id && candidate.type === action.type && candidate.tileId === action.tileId);
    if (!legal) return false;
    const selectionScope = riverSelectionScope(current);
    const previousSave = legal.type === 'next' ? active.getSavedGame() : null;
    const advancingEndless = previousSave?.matchLength === 'endless';
    if (advancingEndless) {
      let recorded = !!recordIdRef.current;
      try { if (recordIdRef.current) observeRecord(recordIdRef.current, previousSave, current); }
      catch { recorded = false; }
      const recordsSaved = flushRecords();
      let gameSaved = true;
      try { localStorage.setItem(SAVE_KEY, JSON.stringify(previousSave)); setSaved(previousSave); }
      catch { gameSaved = false; }
      if ((!recorded || !recordsSaved || !gameSaved) && !continueWithoutSaving) {
        setUnsavedNext(legal);
        return false;
      }
    }
    if (legal.type === 'next' && !afterCollect && roundPresentation.collect(() => dispatch(legal, continueWithoutSaving, true))) return true;
    recordTransitionRef.current = advancingEndless;
    try {
      if (legal.type === 'next') roundPresentation.deal(active);
      if (!active.dispatch(legal.id)) { if (legal.type === 'next') roundPresentation.cancel(); return false; }
      if (legal.type === 'next' && active.getSnapshot().status !== 'playing') roundPresentation.cancel();
      if (advancingEndless) {
        const nextSave = active.getSavedGame();
        try { recordIdRef.current = beginRecord(nextSave, { resume: true }); observeRecord(recordIdRef.current, nextSave, active.getSnapshot()); }
        catch { recordIdRef.current = null; setNotice('本地牌谱暂时无法保存，当前对局仍可继续。'); }
        try { localStorage.setItem(SAVE_KEY, JSON.stringify(nextSave)); setSaved(nextSave); }
        catch { setNotice('本地存档不可用，当前对局仍可继续。'); }
        setUnsavedNext(null);
      }
    } catch (error) {
      if (legal.type === 'next') roundPresentation.cancel();
      setNotice(error instanceof Error ? error.message : '本次操作未能完成。'); return false;
    } finally { recordTransitionRef.current = false; }
    if ((legal.type === 'discard' || legal.type === 'riichi') && legal.tileId) {
      handOrder.forget(legal.tileId);
      setDiscardIntent({ sequence: ++discardSequence.current, tileId: legal.tileId, selectionScope });
    }
    if (legal.type === 'exchange') clickSound();
    else { setSelectedId(null); setRiichiMode(false); }
    return true;
  }
  function sortHand() { handOrder.sortOnce(); refreshHandOrder(value => value + 1); clickSound(); }
  function prepareBackup() {
    const active = sessionRef.current;
    const currentSave = active?.getSavedGame();
    if (active && currentSave) {
      if (!recordIdRef.current) recordIdRef.current = beginRecord(currentSave, { resume: true });
      observeRecord(recordIdRef.current, currentSave, active.getSnapshot());
    }
    flushRecords();
    return { savedGame: currentSave, preferences: JSON.parse(preferenceJson) as Preferences };
  }
  function stopSessionForRestore() {
    restoringRef.current = true;
    roundPresentation.cancel();
    const active = sessionRef.current;
    sessionRef.current = null;
    recordIdRef.current = null;
    active?.dispose();
    setSession(null);
  }
  function finishDataRestore() {
    stopSessionForRestore();
    window.location.reload();
  }
  function requireDataRecovery(text: string) {
    stopSessionForRestore();
    setRecoveryBackup(current => current ?? text);
  }
  function exportReplay() {
    if (!session) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify(session.exportReplay(), null, 2)], { type: 'application/json' }));
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = `雀境-${activeMode.shortName}-${snapshot?.seed ?? '牌谱'}.json`; anchor.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); setNotice('牌谱已导出。');
  }

  const human = snapshot?.players.find(player => player.isHuman);
  const handScope = snapshot ? `${snapshot.mode}:${snapshot.seed}:${snapshot.round.wind}:${snapshot.round.hand}:${snapshot.round.honba}:${snapshot.round.dealer}:${snapshot.round.sequence ?? ''}` : 'lobby';
  const displayHand = snapshot ? handOrder.reconcile(human?.hand ?? [], handScope, autoSort) : undefined;
  const exchanging = snapshot?.phase === 'exchange';
  const selectedTile = displayHand?.find(tile => tile.id === selectedId);
  const targetActionType = exchanging ? 'exchange' : riichiMode ? 'riichi' : 'discard';
  const actionTiles = (snapshot?.actions ?? []).filter(action => action.type === targetActionType);
  const selectable = displayHand?.filter(tile => actionTiles.some(action => action.tileId === tile.id || (!action.tileId && action.tile === tile.tile))) ?? [];
  const selectedAction = actionTiles.find(action => action.tileId === selectedId || (!action.tileId && action.tile === selectedTile?.tile));
  const specialActions = snapshot?.actions.filter(action => !['discard', 'riichi', 'next', 'exchange', 'ron', 'tsumo'].includes(action.type)) ?? [];
  const winActions = snapshot?.actions.filter(action => action.type === 'ron' || action.type === 'tsumo') ?? [];
  const ronNotice = useRonFeedback(snapshot, session);
  const hasResponseFeedback = winActions.length > 0 || !!ronNotice;
  const canRiichi = !!snapshot?.actions.some(action => action.type === 'riichi');
  const ownTurn = !!snapshot?.actions.some(action => action.type === 'discard');
  const discardPrompt = human?.riichi ? '已立直 · 只能摸切' : human?.voidSuit && human.hand.some(tile => tile.tile[0] === human.voidSuit) ? '先打缺门' : '请出牌';
  const inRound = snapshot?.status === 'playing';
  // Deal/reveal animations, replays and the lobby still use the physical hand.
  const hasPixelRack = pixelMode && !!inRound && !!displayHand?.length && !roundPresentation.busy;
  const desktopPlay = pixelMode && desktopViewport && !!inRound;
  const focusDesk = desktopPlay && !desktopReadView;
  const riverWings = hasPixelRack && desktopSpace && desktopReadView && snapshot
    ? { snapshot, theme, selected: highlightedTile, onOpen: (seat: number) => setShowRivers({ seat }) } : null;
  const tableRivers = desktopPlay && hasPixelRack && !riverWings;
  const last = focusDesk ? snapshot?.lastDiscard : null;
  const lastSeat = last && snapshot?.players.find(p => p.id === last.playerId);
  const lastTile = last && lastSeat ? lastSeat.discards[last.riverIndex] : null;
  const latestLine = lastSeat && lastTile && !lastTile.called ? `${lastSeat.isHuman ? '你' : lastSeat.name} 打出 ${tileName(lastTile.tile)}` : null;
  useEffect(() => { if (!desktopPlay) setDeskMenu(false); }, [desktopPlay]);
  const discardAction = ownTurn && inRound && !exchanging ? riichiMode ? 'riichi' : 'discard' : null;
  const nextAction = snapshot?.actions.find(action => action.type === 'next');
  const pendingWinFeedback = !!snapshot?.latestWin && !seenWins.current.has(snapshot.latestWin.id);
  // The first bookmark is the stage itself; a sheet or a view pulls its own bookmark out.
  const railActive: RailTarget = showRivers ? 'rivers' : panel && panel !== 'log' ? panel : experiencePanel ?? 'stage';

  function selectTile(tile: HandTile) {
    if (roundPresentation.busy) return;
    if (!selectable.some(item => item.id === tile.id)) return;
    if (exchanging) { const action = actionTiles.find(item => item.tileId === tile.id); if (action) dispatch(action); return; }
    if (selectedId === tile.id && selectedAction) dispatch(selectedAction);
    else { setSelectedId(tile.id); clickSound(); }
  }
  function discardTile(tileId: string, selectionScope: string, action: 'discard' | 'riichi'): boolean {
    const current = sessionRef.current?.getSnapshot();
    if (!current || !discardAction || action !== discardAction || current.status !== 'playing'
      || riverSelectionScope(current) !== selectionScope
      || !current.players.find(player => player.isHuman)?.hand.some(tile => tile.id === tileId)) return false;
    const legal = current.actions.find(candidate => candidate.type === action && candidate.tileId === tileId);
    return !!legal && dispatch(legal);
  }
  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if (roundPresentation.busy || deskMenu || event.defaultPrevented) return;
      if (showRivers) { if (event.key === 'Escape') setShowRivers(false); return; }
      if (mobileToolsOpen) { if (event.key === 'Escape') setMobileToolsOpen(false); return; }
      if (panel || experiencePanel || unsavedNext || recoveryBackup || event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement) return;
      if (event.key === 'Escape') { setSelectedId(null); setRiichiMode(false); return; }
      if (!ownTurn && !exchanging) return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault(); const index = selectable.findIndex(tile => tile.id === selectedId), direction = event.key === 'ArrowRight' ? 1 : -1;
        const next = selectable[index < 0 ? direction > 0 ? 0 : selectable.length - 1 : (index + direction + selectable.length) % selectable.length];
        setSelectedId(next?.id ?? null);
        if (hasPixelRack && next) document.getElementById(`pixel-hand-${next.id}`)?.focus();
        clickSound();
      }
      if (event.key === 'Enter' && selectedAction && !(event.target instanceof HTMLButtonElement)) { event.preventDefault(); dispatch(selectedAction); }
    };
    window.addEventListener('keydown', keydown); return () => window.removeEventListener('keydown', keydown);
  }, [snapshot?.revision, selectedId, riichiMode, panel, experiencePanel, unsavedNext, recoveryBackup, showRivers, mobileToolsOpen, deskMenu, autoSort, displayHand, hasPixelRack, roundPresentation.busy]);

  const liveTableFeedback = !reducedMotion && !panel && !experiencePanel && !showRivers && !deskMenu && !mobileToolsOpen && !unsavedNext && !recoveryBackup && !celebration && !feedbackEvent;
  const promptTitle = !snapshot ? '' : riichiMode ? '选择立直宣言牌'
    : exchanging ? snapshot.autoPlay && !activeAutoExchangeThree ? '确认换三张后继续托管' : '换三张'
    : ownTurn ? discardPrompt
    : snapshot.phase === 'response' ? '请选择操作'
    : displayScoringText(snapshot.message, snapshot.mode, scoringPlayers);
  const waitingLabel = snapshot && !desktopPlay && !ownTurn && !exchanging && specialActions.length === 0 && winActions.length === 0 && inRound ? snapshot.autoPlay ? '托管中' : '等待出牌' : null;
  // The band reads left to right like the table itself: left seat, far seat, right seat.
  const seatPlates = !snapshot || riverWings || tableRivers ? [] : snapshot.players
    .filter(player => !player.isHuman)
    .slice()
    .sort((a, b) => pixelMode ? 0 : tableSeat(b.id, snapshot.players.length) - tableSeat(a.id, snapshot.players.length))
    .map(player => <SeatPlate key={player.id} player={player} side={tableSeat(player.id, snapshot.players.length)} active={snapshot.turn === player.id && inRound} won={!!player.hasWon} difficulty={activeDifficulty.label} unit={unit} theme={theme} pixelMode={pixelMode} onOpenRivers={() => setShowRivers(true)} />);

  return <GameHints.Provider value={hintProps}><div className={`app theme-${themeId} ${session ? 'is-playing' : 'is-lobby'}${pixelMode ? ' pixel-mode' : ''}${desktopPlay ? ' desk-play' : ''}${focusDesk ? ' desk-focus' : ''}`} style={themeVariables(theme)} onPointerDownCapture={() => { void audioRef.current?.unlock(); }} onKeyDownCapture={() => { void audioRef.current?.unlock(); }}>
    {pixelMode ? <TopBar theme={theme} pixelMode={pixelMode} heading={session ? activeMode.name : '自在一桌，各有章法'} detail={session ? `${activeDifficulty.label} AI` : null} onLeave={leaveTable}>
      {desktopPlay && snapshot ? <nav className="header-actions desk-navigation" aria-label="游戏工具">
        <button type="button" className={`nav-button desk-nav-button ${desktopReadView ? 'is-active' : ''}`} role="switch" aria-label="读牌视图" aria-checked={desktopReadView}
          {...hintProps(desktopReadView ? '收起读牌信息，回到简洁牌桌' : '展开牌河与听牌分析')} onClick={() => setDesktopReadView(!desktopReadView)}>
          <Icon name="river" size={16} />{desktopReadView ? '收起读牌' : '读牌'}</button>
        {desktopReadView && !desktopSpace && <button type="button" className="nav-button desk-nav-button" aria-haspopup="dialog" onClick={() => setShowRivers(true)}>牌河全览</button>}
        <DesktopPlayMenu open={deskMenu} onOpen={setDeskMenu} primary={[
          { label: '理牌', run: sortHand, disabled: !displayHand?.length || roundPresentation.busy },
          { label: '切换视角', ariaLabel: view === 'overhead' ? '切换透视视角' : '切换俯视视角', run: () => setView(view === 'overhead' ? 'perspective' : 'overhead') },
          { label: snapshot.autoPlay ? '接管对局' : '开启托管', run: () => session?.setAutoPlay(!snapshot.autoPlay) },
          { label: '牌河全览', run: () => setShowRivers(true) },
          { label: '游戏设置', run: () => setPanel('settings') },
          { label: '保存并返回大厅', run: leaveTable },
        ]} more={[
          { label: '对局记录', run: () => setPanel('log') }, { label: '规则', run: () => setPanel('rules') },
          { label: '保存并查看牌谱', run: () => openExperience('library') }, { label: '本地战绩', run: () => openExperience('stats') },
          { label: '新手帮助', run: () => openExperience('help') }, { label: '牌桌主题', run: () => setPanel('themes') },
        ]} />
      </nav> : <ClassicNav inGame={!!snapshot} mobileToolsOpen={mobileToolsOpen} onToggleMobileTools={() => setMobileToolsOpen(!mobileToolsOpen)}
        onRivers={() => { setMobileToolsOpen(false); setShowRivers(true); }} onLibrary={() => openExperience('library')} onStats={() => openExperience('stats')} onHelp={() => openExperience('help')}
        onRules={() => setPanel('rules')} onThemes={() => setPanel('themes')} onSettings={() => setPanel('settings')} onLeave={leaveTable} />}
    </TopBar> : <Rail inGame={!!snapshot} active={railActive} mobileOpen={mobileNavOpen} onToggleMobile={() => setMobileNavOpen(open => !open)}
      onStage={() => { setPanel(null); setExperiencePanel(null); setShowRivers(false); setMobileNavOpen(false); }}
      onRivers={() => { setMobileNavOpen(false); setPanel(null); if (experiencePanel) { flushRecords(); setExperiencePanel(null); } setShowRivers(true); }}
      onLibrary={() => openExperience('library')} onStats={() => openExperience('stats')} onHelp={() => openExperience('help')}
      onRules={() => togglePanel('rules')} onThemes={() => togglePanel('themes')} onSettings={() => togglePanel('settings')}
      onLeave={leaveTable} toolsOpen={mobileToolsOpen} onToggleTools={() => setMobileToolsOpen(open => !open)} />}
    {mobileToolsOpen && <button type="button" className="mobile-tools-backdrop" aria-label="关闭牌桌工具" onClick={() => setMobileToolsOpen(false)} />}

    <TableActionNotes session={session} snapshot={snapshot} callsOnTable={!webglFailed} stage={liveTableFeedback
      ? hasPixelRack ? (riverWings ? 'wings' : tableRivers ? 'field' : 'rack') : !pixelMode && inRound && desktopViewport && !roundPresentation.busy ? 'classic' : null : null}><main className="game-shell">
      <div className={riverWings ? 'table-workspace has-desk-rivers' : 'table-workspace'}>
        {riverWings && <DesktopRiverWing key="left" edge="left" {...riverWings} />}
        <div className={hasPixelRack ? 'table-area pixel-rack-table' : 'table-area'} aria-label={pixelMode ? '像素麻将牌桌' : '3D 麻将牌桌'}>
          {experiencePanel !== 'library' && <SceneBoundary><MahjongTable snapshot={snapshot} showMeldCalls={liveTableFeedback && !webglFailed} sessionIdentity={session} roundPresentation={roundPresentation.phase} revealedHands={roundPresentation.revealedHands} displayHand={displayHand} externalHand={hasPixelRack} screenRivers={tableRivers} selectedId={selectedId} highlightedTile={highlightedTile} selectedIds={snapshot?.setupSelection} interactiveIds={roundPresentation.busy || showRivers ? [] : selectable.map(tile => tile.id)} onSelect={selectTile} onTileDiscard={discardTile} discardAction={discardAction} discardIntent={discardIntent} view={view} theme={theme} celebration={reducedMotion || roundPresentation.phase?.kind === 'reveal' ? null : celebration} reducedMotion={reducedMotion} previewPlayerCount={selectedMode.players} onFailure={() => setWebglFailed(true)} onRestore={() => setWebglFailed(false)} /></SceneBoundary>}
          <div className="table-vignette" />
          {tableRivers && snapshot && <TableRiverField snapshot={snapshot} theme={theme} selected={highlightedTile} onOpen={seat => setShowRivers({ seat })} />}
          {!desktopPlay && <TableTools inGame={!!snapshot} mobileOpen={mobileToolsOpen} pixelMode={pixelMode}
            exchangeThreeEnabled={exchangeThreeEnabled} autoExchangeThree={activeAutoExchangeThree} onAutoExchangeThree={changeAutoExchangeThree}
            riichiHints={riichiHints} onRiichiHints={setRiichiHints} autoSort={autoSort} onAutoSort={setAutoSort}
            onSort={sortHand} canSort={!!displayHand?.length}
            view={view} onToggleView={() => setView(view === 'overhead' ? 'perspective' : 'overhead')}
            sound={sound} onToggleSound={() => setSound(!sound)}
            onLog={() => setPanel(panel === 'log' ? null : 'log')} onCloseMobile={() => setMobileToolsOpen(false)} />}
          {snapshot && <>
            {/* Classic play keeps the round readout and dora in one ledger slip; every opponent sits by their own seat. */}
            {pixelMode ? <>
              <RoundChip snapshot={snapshot} isJapanese={isJapanese} />
              <DoraChip snapshot={snapshot} theme={theme} />
              {seatPlates}
            </> : <>
              <div className="table-ledger">
                <RoundChip snapshot={snapshot} isJapanese={isJapanese} />
                <DoraChip snapshot={snapshot} theme={theme} />
              </div>
              {seatPlates}
            </>}
            <TableCaption highlightedTile={highlightedTile} selectedName={tileName(selectedTile?.tile ?? highlightedTile ?? '')} inRiver={riverMatches.inRiverCount} inMeld={riverMatches.inMeldCount} fallback={`${theme.name} · ${activeMode.name}`} />
          </>}
          {!snapshot && <Lobby pixelMode={pixelMode} family={family} onFamily={setFamily} modeId={modeId} onMode={setModeId} difficulty={difficulty} onDifficulty={setDifficulty}
            matchLength={matchLength} onMatchLength={setMatchLength} exchangeThree={exchangeThree} onExchangeThree={setExchangeThree}
            sichuanOptions={sichuanOptions} onSichuanOptions={setSichuanOptions} autoExchangeThree={activeAutoExchangeThree} onAutoExchangeThree={changeAutoExchangeThree}
            theme={theme} onOpenThemes={() => setPanel('themes')} saved={saved} onResume={() => startGame(true)} onStart={() => startGame()} disabled={webglFailed} />}
          {webglFailed && <div className="webgl-notice">3D 图形连接已中断，请刷新页面恢复存档。</div>}
          {!focusDesk && <DiscardFeedback snapshot={snapshot} sessionKey={session} theme={theme} reducedMotion={reducedMotion} />}
          {snapshot && !focusDesk && <RiichiAssistPanel snapshot={snapshot} selectedTile={selectedTile} riichiMode={riichiMode} theme={theme} showDetails={riichiHints} />}
          {snapshot && (!focusDesk || !!snapshot.selfWinNotice) && <RegionalAssistPanel snapshot={snapshot} session={session} selectedTile={selectedTile} notice={ronNotice} theme={theme} showDetails={!focusDesk && riichiHints} />}
        </div>
        {riverWings && <DesktopRiverWing key="right" edge="right" {...riverWings} />}
      </div>

      {hasPixelRack && snapshot && displayHand && <PixelHandRack hand={displayHand} selectable={selectable} selectedId={selectedId}
        exchangeIds={exchanging ? snapshot.setupSelection ?? [] : undefined} scope={riverSelectionScope(snapshot)} theme={theme}
        blocked={!!(panel || experiencePanel || showRivers || mobileToolsOpen || deskMenu || unsavedNext || recoveryBackup)}
        action={discardAction} onSelect={selectTile} onHighlight={id => { setSelectedId(id); clickSound(); }} onDrop={discardTile} />}
      {snapshot ? <PlayDock snapshot={snapshot} theme={theme} pixelMode={pixelMode} human={human} unit={unit} busy={roundPresentation.busy}
        hasResponseFeedback={hasResponseFeedback} winAction={winActions[0]} ronNotice={ronNotice}
        promptTitle={promptTitle} promptDetail={exchanging ? `同花色 · 已选 ${snapshot.setupSelection?.length ?? 0}/3` : null}
        latestLine={latestLine} furiten={focusDesk && !!snapshot.riichiAssist?.furiten.active}
        onHelp={() => isJapanese ? openExperience('help', 'yaku') : setPanel('rules')} helpLabel={isJapanese ? '查看常见役' : '查看本桌规则'}
        quickControls={snapshot.quickControls ?? quickPreferences} onQuickControls={changeQuickControls} showQuickControls={inRound} quickControlsActiveOnly={desktopPlay}
        specialActions={specialActions} winActions={winActions} canRiichi={canRiichi} riichiMode={riichiMode} onToggleRiichi={() => { setRiichiMode(!riichiMode); setSelectedId(null); }}
        ownTurn={ownTurn} selectedTile={selectedTile} selectedAction={selectedAction} onAction={dispatch} waitingLabel={waitingLabel}
        desktopPlay={desktopPlay} autoPlay={snapshot.autoPlay} onToggleAutoPlay={() => session?.setAutoPlay(!snapshot.autoPlay)}
        autoDifficultyValue={autoPlayDifficultyValue} onAutoDifficulty={changeAutoPlayDifficulty} tableDifficulty={activeDifficulty.label}
        hasPixelRack={hasPixelRack} selectable={selectable} onFocusTile={tile => setSelectedId(tile.id)} onSelectTile={selectTile} /> : null}
    </main></TableActionNotes>

    {snapshot?.result && roundPresentation.settlementReady && !roundPresentation.busy && !celebration && !feedbackEvent && !pendingWinFeedback && (snapshot.status === 'roundEnd' || snapshot.status === 'matchEnd') && <RoundSettlement snapshot={snapshot} theme={theme} reducedMotion={reducedMotion || !winEffects} onNext={() => nextAction && dispatch(nextAction)} onRestart={() => startGame()} onLobby={leaveTable} onExport={exportReplay} />}

    {panel === 'rules' && <RulesPanel mode={activeMode} ruleVersion={activeRuleVersion} ruleNotes={ruleNotes} onClose={() => setPanel(null)} />}
    {panel === 'themes' && <ThemesPanel value={themeId} pixel={pixelMode} onChange={setThemeId} onClose={() => setPanel(null)} />}
    {panel === 'log' && <LogPanel modeName={activeMode.name} difficulty={activeDifficulty.label} seed={snapshot?.seed ?? '—'} modeId={snapshot?.mode} players={scoringPlayers} log={snapshot?.log ?? []} onExport={exportReplay} onClose={() => setPanel(null)} />}
    {panel === 'settings' && <SettingsPanel onClose={() => setPanel(null)}
      autoPlayDifficultyValue={autoPlayDifficultyValue} onAutoPlayDifficulty={changeAutoPlayDifficulty} tableDifficulty={activeDifficulty.label}
      exchangeThreeEnabled={exchangeThreeEnabled} autoExchangeThree={activeAutoExchangeThree} onAutoExchangeThree={changeAutoExchangeThree}
      quickControls={snapshot?.quickControls ?? quickPreferences} onQuickControls={changeQuickControls}
      riichiHints={riichiHints} onRiichiHints={setRiichiHints} autoSort={autoSort} onAutoSort={setAutoSort} speed={speed} onSpeed={setSpeed}
      sound={sound} onSound={setSound} masterVolume={masterVolume} onMasterVolume={setMasterVolume} effectsVolume={effectsVolume} onEffectsVolume={setEffectsVolume} ambienceVolume={ambienceVolume} onAmbienceVolume={setAmbienceVolume}
      bgm={bgm} onBgm={setBgm} musicVolume={musicVolume} onMusicVolume={setMusicVolume} onPreviewSound={() => audioRef.current?.preview()}
      pixelMode={pixelMode} onTogglePixelMode={() => setPixelMode(on => !on)}
      winEffects={winEffects} onWinEffects={value => { setWinEffects(value); if (winEffects) setCelebration(null); }}
      onPreviewWinEffect={() => { audioRef.current?.previewWin('yakuman'); setPanel(null); setCelebration({ id: `preview-${Date.now()}`, tier: 3, title: '役 满', subtitle: '', playerName: '你', preview: true }); }}
      themeId={themeId} onTheme={setThemeId}
      backup={<DataBackupControls prepareExport={prepareBackup} onRestored={finishDataRestore} onRecoveryRequired={requireDataRecovery} />}
      seed={seed} onSeed={setSeed} inGame={!!session} onExportReplay={exportReplay} onLeave={leaveTable} />}

    {showRivers && snapshot && <RiverOverview snapshot={snapshot} theme={theme} highlightedTile={highlightedTile} initialSeat={typeof showRivers === 'object' ? showRivers.seat : undefined} onClose={() => setShowRivers(false)} />}
    {experiencePanel === 'library' && <ReplayLibrary theme={theme} onClose={() => setExperiencePanel(null)} />}
    {experiencePanel === 'stats' && <ExperienceDialog title="本地战绩" onClose={() => setExperiencePanel(null)}><StatsPanel onLibrary={() => openExperience('library')} /></ExperienceDialog>}
    {experiencePanel === 'help' && <ExperienceDialog title="新手帮助" onClose={() => setExperiencePanel(null)}><HelpCenter key={helpLesson} initialLesson={helpLesson} mode={activeMode.id} theme={theme} rules={ruleNotes} sichuanRules={isSichuan ? ruleNotes : undefined} sichuanVersion={isSichuan ? activeSichuanOptions.version : undefined} onRules={() => { setExperiencePanel(null); setPanel('rules'); }} /></ExperienceDialog>}
    {recoveryBackup && <DataRecoveryDialog backupText={recoveryBackup} onRestored={finishDataRestore} />}
    {unsavedNext && <div className="storage-warning"><ExperienceDialog title="本地记录未能保存" onClose={() => setUnsavedNext(null)}><p>牌谱或存档未能写入本地。继续后仍可游戏，但关闭或刷新页面可能丢失未保存的记录。</p><div className="storage-warning-actions"><button className="btn btn-quiet" type="button" onClick={() => setUnsavedNext(null)}>留在结算页</button><button className="btn btn-primary" type="button" onClick={() => dispatch(unsavedNext, true)}>继续下一局</button></div></ExperienceDialog></div>}
    {feedbackEvent && snapshot && roundPresentation.phase?.kind !== 'reveal' && <WinFeedback key={feedbackEvent.id} event={feedbackEvent} snapshot={snapshot} reduced={reducedMotion || !winEffects} onDone={() => setFeedbackEvent(null)} />}
    {celebration && roundPresentation.phase?.kind !== 'reveal' && <WinCelebration effect={celebration} pixel={pixelMode} reduced={reducedMotion} dismiss={() => setCelebration(null)} />}
    {notice && <div className="toast" role="status">{notice}</div>}
    {pixelMode && <PixelHintLayer />}
  </div></GameHints.Provider>;
}
