import type { ReactNode } from 'react';

export type IconName =
  | 'settings' | 'book' | 'palette' | 'log' | 'chart' | 'help' | 'home' | 'river' | 'sort' | 'view'
  | 'sound' | 'mute' | 'bot' | 'menu' | 'close' | 'arrow' | 'download' | 'upload' | 'restart'
  | 'check' | 'chevron' | 'play' | 'pause' | 'prev' | 'next' | 'star' | 'trash' | 'search'
  | 'eye' | 'sparkle' | 'info';

/* One 24px grid, one stroke weight. Drawn for 16–22px rendering. */
const paths: Record<IconName, ReactNode> = {
  settings: <><path d="M4 7h9M17.5 7H20M4 17h2.5M11 17h9" /><circle cx="15.2" cy="7" r="2.2" /><circle cx="8.8" cy="17" r="2.2" /></>,
  book: <><path d="M12 6.5c-2.4-1.6-5.4-1.9-8-1.2v13.2c2.6-.7 5.6-.4 8 1.2 2.4-1.6 5.4-1.9 8-1.2V5.3c-2.6-.7-5.6-.4-8 1.2Z" /><path d="M12 6.5v13.2" /></>,
  palette: <><path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.8-.8 1.8-1.7 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-.9.8-1.7 1.8-1.7H16a5 5 0 0 0 5-5c0-4-4-7.2-9-7.2Z" /><path d="M7.6 11.6h.01M10.4 7.6h.01M15 8h.01" /></>,
  log: <><path d="M6 4h12a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Z" /><path d="M8.5 9h7M8.5 12.5h7M8.5 16h4" /></>,
  chart: <><path d="M4 4v16h16" /><path d="M8.5 16v-4M12.5 16V8M16.5 16v-6" /></>,
  help: <><circle cx="12" cy="12" r="9" /><path d="M9.6 9.3a2.5 2.5 0 1 1 3.9 2.1c-.9.6-1.5 1.1-1.5 2.1" /><path d="M12 16.8h.01" /></>,
  home: <><path d="M4 11.5 12 4l8 7.5" /><path d="M6 10v9.5h12V10" /><path d="M10 19.5v-5h4v5" /></>,
  river: <><rect x="3.5" y="4.5" width="4.5" height="6.5" rx="1.2" /><rect x="9.75" y="4.5" width="4.5" height="6.5" rx="1.2" /><rect x="16" y="4.5" width="4.5" height="6.5" rx="1.2" /><rect x="3.5" y="13.5" width="4.5" height="6.5" rx="1.2" /><rect x="9.75" y="13.5" width="4.5" height="6.5" rx="1.2" /></>,
  sort: <><path d="M4 6.5h10M4 12h7M4 17.5h4" /><path d="M17.5 5v14m-3-3 3 3 3-3" /></>,
  view: <><path d="m12 3.5 8.5 4.7L12 13 3.5 8.2 12 3.5Z" /><path d="m3.5 12.2 8.5 4.8 8.5-4.8" /><path d="m3.5 16 8.5 4.8 8.5-4.8" /></>,
  sound: <><path d="M4 9.5v5h3l4.5 3.8V5.7L7 9.5H4Z" /><path d="M15 9.2a4 4 0 0 1 0 5.6M17.6 6.6a7.6 7.6 0 0 1 0 10.8" /></>,
  mute: <><path d="M4 9.5v5h3l4.5 3.8V5.7L7 9.5H4Z" /><path d="m16 9.5 5 5m0-5-5 5" /></>,
  bot: <><rect x="4.5" y="8" width="15" height="11" rx="3.5" /><path d="M12 8V4.5M9.5 14.6h5" /><path d="M8.6 11.4h.01M15.4 11.4h.01" /><path d="M2.5 13v2M21.5 13v2" /></>,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  close: <path d="m6 6 12 12M6 18 18 6" />,
  arrow: <path d="M4 12h15m-6-6 6 6-6 6" />,
  download: <><path d="M12 4v11m-4.5-4.5L12 15l4.5-4.5" /><path d="M4.5 17v2.5h15V17" /></>,
  upload: <><path d="M12 15V4m-4.5 4.5L12 4l4.5 4.5" /><path d="M4.5 17v2.5h15V17" /></>,
  restart: <><path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5" /><path d="M4.5 4.5v4.2h4.2" /></>,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  chevron: <path d="m6 9 6 6 6-6" />,
  play: <path d="M8 5.5v13l10.5-6.5L8 5.5Z" />,
  pause: <path d="M8.5 5.5v13M15.5 5.5v13" />,
  prev: <path d="M6.5 5.5v13M18 5.5v13L8.5 12 18 5.5Z" />,
  next: <path d="M17.5 5.5v13M6 5.5v13L15.5 12 6 5.5Z" />,
  star: <path d="m12 4 2.4 5 5.5.7-4 3.9 1 5.5-4.9-2.7-4.9 2.7 1-5.5-4-3.9 5.5-.7L12 4Z" />,
  trash: <><path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l.8 12h9.4l.8-12" /><path d="M10 11v5M14 11v5" /></>,
  search: <><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4 4" /></>,
  eye: <><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="2.8" /></>,
  sparkle: <><path d="M12 3.5 13.8 9l5.7 1.8-5.7 1.8L12 18.5l-1.8-5.9L4.5 10.8 10.2 9 12 3.5Z" /><path d="M19 3.5v3M17.5 5h3" /></>,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5.5M12 7.5h.01" /></>,
};

export function Icon({ name, size = 18, className }: { name: IconName; size?: number; className?: string }) {
  return <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}
