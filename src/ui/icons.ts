// 顶栏、HUD 与面板用到的内联 SVG 图标集（24 枚，统一 24×24 网格、1.65 描边、currentColor）。
export type IconName =
  | 'sound'
  | 'mute'
  | 'moon'
  | 'sun'
  | 'map'
  | 'help'
  | 'gear'
  | 'shop'
  | 'chat'
  | 'book'
  | 'camera'
  | 'bell'
  | 'lantern'
  | 'ramen'
  | 'tea'
  | 'pin'
  | 'walk'
  | 'lock'
  | 'key'
  | 'star'
  | 'heart'
  | 'eye'
  | 'back'
  | 'close'
  | 'quest';

const icons: Record<IconName, string> = {
  sound: '<path d="M3 9h4l5-4v14l-5-4H3zM15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  mute: '<path d="M3 9h4l5-4v14l-5-4H3zM16 9l5 6m0-6-5 6"/>',
  moon: '<path d="M20 14.3A8 8 0 0 1 9.7 4a8.5 8.5 0 1 0 10.3 10.3Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>',
  map: '<path d="m3 5 6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15m6-12v15"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1.03 1.56V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1.11-1.56 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0 .34-1.87 1.7 1.7 0 0 0-1.56-1.03H3a2 2 0 1 1 0-4h.09a1.7 1.7 0 0 0 1.56-1.11 1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34h.01a1.7 1.7 0 0 0 1.03-1.56V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1.03 1.56 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87v.01a1.7 1.7 0 0 0 1.56 1.03H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1.03z"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.3a2.6 2.6 0 1 1 4 2.3c-1.5.8-1.6 1.5-1.6 2.7m.1 2v.2"/>',
  shop: '<path d="M3 9l1.6-4h14.8L21 9M4 9v11h16V9M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/><path d="M10 20v-5h4v5"/>',
  chat: '<path d="M4 5h16v12H9l-5 4zM8 10h8M8 13h5"/>',
  book: '<path d="M4 5c3-1 5-1 8 1 3-2 5-2 8-1v14c-3-1-5-1-8 1-3-2-5-2-8-1zM12 6v14"/>',
  camera: '<path d="M3 8h4l2-3h6l2 3h4v12H3z"/><circle cx="12" cy="13" r="3.5"/>',
  bell: '<path d="M6 17h12l-1.5-2.5V10a4.5 4.5 0 0 0-9 0v4.5zM10 20a2 2 0 0 0 4 0M12 3v2"/>',
  lantern: '<path d="M12 3v3M8 6h8l2 5-2 6H8l-2-6zM9 17h6M9 20h6M12 6v11"/>',
  ramen: '<path d="M4 11h16a8 8 0 0 1-16 0zM7 20h10M9 4c0 1.5-1 1.5-1 3m5-3c0 1.5-1 1.5-1 3m5-3c0 1.5-1 1.5-1 3"/>',
  tea: '<path d="M5 8h11v6a5 5 0 0 1-10 0zM16 10h2a2.5 2.5 0 0 1 0 5h-2M4 21h14M9 3c0 1.5-1 2-1 3"/>',
  pin: '<path d="M12 21s7-6.3 7-12a7 7 0 1 0-14 0c0 5.7 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>',
  walk: '<circle cx="13" cy="4.5" r="2"/><path d="M12 8l-3 5 3 2 1 5M12 8l4 2 2 4M9 13l-2 7"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="1.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9 2 2-2 2 1.5 1.5-2.5 2.5-1.5-1.5-2 2"/>',
  star: '<path d="M12 3l2.7 5.8 6.3.8-4.6 4.4 1.2 6.2L12 17.1 6.4 20.2l1.2-6.2L3 9.6l6.3-.8z"/>',
  heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  back: '<path d="M20 12H4m6-6-6 6 6 6"/>',
  close: '<path d="M5 5l14 14M19 5L5 19"/>',
  quest: '<path d="M6 3h12v18l-6-3-6 3zM9 8h6M9 12h4"/>',
};

export function iconSvg(name: IconName): string {
  return (
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    icons[name] +
    '</svg>'
  );
}

export const ICON_NAMES: IconName[] = Object.keys(icons) as IconName[];
