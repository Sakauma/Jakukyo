import type { CSSProperties } from 'react';

export type ThemeId = 'jade' | 'sakura' | 'midnight' | 'contrast';

/** A theme changes the actual lit table and tiles as well as the surrounding UI. */
export interface TableTheme {
  id: ThemeId;
  /** Rendering style is independent of the chosen room (and its audio). */
  pixel?: boolean;
  name: string;
  subtitle: string;
  motif: 'weave' | 'petal' | 'stars' | 'plain';
  background: string;
  felt: string;
  rail: string;
  trim: string;
  tileBack: string;
  tileFace: string;
  /** Warm bone-china body for the lit 3D tiles; omitted keeps the plain face colour. */
  boneFace?: string;
  ink: string;
  red: string;
  green: string;
  light: string;
  fillLight: string;
  exposure: number;
  /**
   * UI colour ramp: `bg` is the paper the room sits on, `panel` a sheet laid on
   * it, `raised` the lightest sheet. `line` is a solid colour so CSS can mix it;
   * `onAccent` is the ink printed on the accent.
   */
  ui: {
    bg: string;
    surface: string;
    panel: string;
    raised: string;
    line: string;
    text: string;
    muted: string;
    accent: string;
    onAccent: string;
    /** Vermilion for winning actions and seals. */
    win: string;
    /** Optional second ink for gains and highlights; defaults to the accent. */
    tint?: string;
  };
}

export const TABLE_THEMES: TableTheme[] = [
  {
    id: 'jade', name: '竹影茶室', subtitle: '宣纸白 · 青瓷 · 墨字', motif: 'weave',
    background: '#f1eee4', felt: '#245f4e', rail: '#493727', trim: '#a99360',
    tileBack: '#205746', tileFace: '#f7f4e9', boneFace: '#f6eed9', ink: '#183039', red: '#a92722', green: '#165735',
    light: '#fff4e2', fillLight: '#c4d8d2', exposure: 1.08,
    ui: { bg: '#f1eee4', surface: '#e7e3d6', panel: '#fbfaf5', raised: '#ffffff', line: '#c2bba8', text: '#2a2925', muted: '#67635a', accent: '#3a7565', onAccent: '#fbfaf5', win: '#b4432f' },
  },
  {
    id: 'sakura', name: '春樱庭院', subtitle: '宣纸白 · 樱粉 · 墨字', motif: 'petal',
    background: '#f4eeea', felt: '#785369', rail: '#845541', trim: '#cfad8e',
    tileBack: '#944e6a', tileFace: '#fbf5eb', boneFace: '#f9f0e0', ink: '#382936', red: '#a92043', green: '#285447',
    light: '#fff2e6', fillLight: '#e7dced', exposure: 1.11,
    ui: { bg: '#f4eeea', surface: '#ebe2dc', panel: '#fdfaf7', raised: '#ffffff', line: '#d0c0b8', text: '#2e2826', muted: '#6c5f5c', accent: '#a8506a', onAccent: '#fdfaf7', win: '#b4432f' },
  },
  {
    id: 'midnight', name: '月下星庭', subtitle: '黛蓝 · 墨青 · 雾金', motif: 'stars',
    background: '#0e1622', felt: '#273f6e', rail: '#20283b', trim: '#8dabc8',
    tileBack: '#314d88', tileFace: '#f0f3fa', boneFace: '#f1eee1', ink: '#142e57', red: '#bb334e', green: '#137466',
    light: '#eef3ff', fillLight: '#b5c4ec', exposure: 1.1,
    ui: { bg: '#0e1622', surface: '#131d2b', panel: '#192638', raised: '#22334a', line: '#3b5069', text: '#e6ecf2', muted: '#9fb0c2', accent: '#c8b27c', onAccent: '#141c26', win: '#d9695a', tint: '#5b9a97' },
  },
  {
    id: 'contrast', name: '清晰棋室', subtitle: '茶席墨绿 · 米白', motif: 'plain',
    background: '#111c18', felt: '#394b55', rail: '#161b20', trim: '#d5dbdf',
    tileBack: '#263b48', tileFace: '#ffffff', ink: '#071526', red: '#ad0928', green: '#006944',
    light: '#ffffff', fillLight: '#ffffff', exposure: 1.1,
    ui: { bg: '#111c18', surface: '#16241f', panel: '#1c2e27', raised: '#263d34', line: '#40594e', text: '#efe9da', muted: '#a9b5a4', accent: '#e3d3a3', onAccent: '#17241f', win: '#d9695a' },
  },
];

// Each room has its own cartridge palette. Keep these objects stable: GPU materials
// and portraits are shared by the live table, replay viewer and illustrated UI.
const pixelColors: Record<ThemeId, [field: string, back: string, night: string, panel: string, raised: string, line: string, accent: string, muted: string]> = {
  jade:     ['#326e62', '#246653', '#132a2c', '#1c3839', '#2b5050', '#608d79', '#ffcf73', '#b4d4ba'],
  sakura:   ['#855870', '#873f66', '#302237', '#443047', '#63435d', '#aa7993', '#ffc998', '#e5c4d0'],
  midnight: ['#38547c', '#334d83', '#18243c', '#263651', '#374d70', '#708bb4', '#a9e5ec', '#bdcde6'],
  contrast: ['#384d58', '#263c4b', '#101820', '#1b2834', '#344655', '#a5bdcc', '#ffe780', '#e7eef3'],
};
const printRails: Record<ThemeId, string> = { jade: '#67483b', sakura: '#6e4549', midnight: '#323c57', contrast: '#36434b' };
const printWins: Record<ThemeId, string> = { jade: '#e0605a', sakura: '#e8607c', midnight: '#e86a84', contrast: '#f0604c' };
const pixelRooms = TABLE_THEMES.map((theme): TableTheme => {
  const [felt, tileBack, background, panel, raised, line, accent, muted] = pixelColors[theme.id];
  const face = theme.id === 'contrast' ? '#ffffff' : '#fff2d4';
  return {
    ...theme, pixel: true, background, felt, rail: printRails[theme.id], trim: accent, tileFace: face, tileBack,
    ink: '#243746', red: '#af3442', green: '#126453', light: '#ffffff', fillLight: '#e0eee7',
    ui: { bg: background, surface: background, panel, raised, line, text: face, muted, accent, onAccent: background, win: printWins[theme.id] },
  };
});

export function themeArtKey(theme: TableTheme) {
  return theme.pixel ? `pixel:${theme.id}` : theme.id;
}

export function getTheme(id?: string, pixel = false): TableTheme {
  const rooms = pixel ? pixelRooms : TABLE_THEMES;
  return rooms.find(theme => theme.id === id) ?? rooms[0];
}

export function tableSeat(id: number, playerCount: number): number {
  // Three-player play leaves the far side empty: both opponents stay easy to read.
  return playerCount === 3 && id === 2 ? 3 : id;
}

/** The single place that turns a theme into CSS custom properties. */
export function themeVariables(theme: TableTheme): CSSProperties {
  const { bg, surface, panel, raised, line, text, muted, accent, onAccent, win, tint } = theme.ui;
  return {
    '--bg': bg, '--surface': surface, '--panel': panel, '--raised': raised, '--line': line,
    '--text': text, '--muted': muted, '--accent': accent, '--on-accent': onAccent, '--win': win,
    '--felt': theme.felt,
    ...(tint ? { '--tint': tint } : {}),
  } as CSSProperties;
}
