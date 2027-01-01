/** Line icons from the llmon design kit (docs/prototype), drawn on a 24px grid. */
const GLYPHS = {
  dashboard:
    '<rect x="3" y="3" width="7" height="7" rx="1.2"/><rect x="14" y="3" width="7" height="7" rx="1.2"/><rect x="3" y="14" width="7" height="7" rx="1.2"/><rect x="14" y="14" width="7" height="7" rx="1.2"/>',
  skills: '<path d="m12 3 10 5-10 5L2 8zm-9 9 9 5 9-5m-18 5 9 5 9-5"/>',
  profile: '<path d="m12 3 10 5-10 5L2 8zm-9 9 9 5 9-5m-18 5 9 5 9-5"/>',
  education: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',
  progress: '<path d="M4 3v17h17M8 16v-5m5 5V6m5 10v-7"/>',
  materials:
    '<path d="M8 3h9l3 3v12a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z"/><path d="M4 7v13a1 1 0 0 0 1 1h11M10 9h7m-7 4h7"/>',
  focus:
    '<circle cx="12" cy="12" r="3"/><path d="M4 8V5a1 1 0 0 1 1-1h3m8 0h3a1 1 0 0 1 1 1v3m0 8v3a1 1 0 0 1-1 1h-3m-8 0H5a1 1 0 0 1-1-1v-3"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  moon: '<path d="M20.4 14.2A8.5 8.5 0 0 1 9.8 3.6 8.7 8.7 0 1 0 20.4 14.2Z"/>',
  keyboard:
    '<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M6 10h.1m4 0h.1m4 0h.1m3 0h.1M7 14h10"/>',
  github:
    '<path fill="currentColor" stroke="none" d="M12 .9a11.1 11.1 0 0 0-3.51 21.63c.56.1.76-.24.76-.53v-2.07c-3.1.68-3.75-1.32-3.75-1.32-.5-1.29-1.24-1.63-1.24-1.63-1.01-.69.08-.68.08-.68 1.12.08 1.7 1.14 1.7 1.14.99 1.69 2.59 1.2 3.22.92.1-.72.39-1.21.71-1.49-2.48-.28-5.08-1.24-5.08-5.5 0-1.22.44-2.22 1.15-3-.12-.28-.5-1.41.1-2.94 0 0 .94-.3 3.05 1.14a10.6 10.6 0 0 1 5.56 0c2.12-1.44 3.05-1.14 3.05-1.14.6 1.53.22 2.66.11 2.94.72.78 1.15 1.78 1.15 3 0 4.27-2.61 5.22-5.1 5.5.4.34.76 1.02.76 2.07V22c0 .3.2.64.76.53A11.1 11.1 0 0 0 12 .9z"/>',
  mic: '<path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3Zm6-3a6 6 0 0 1-12 0M12 18v3"/>',
  stop: '<path d="M7 7h10v10H7z"/>',
  send: '<path d="M5 12h13M13 6l6 6-6 6"/>',
  skip: '<path d="M6 5.5v13l9-6.5-9-6.5ZM18.5 5.5v13"/>',
  scenery:
    '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m3 17 5-6 4 4.5 3-3.5 6 6"/><circle cx="15.5" cy="8.5" r="1.5"/>',
  motion: '<path d="M3 9c3-4 6-4 9 0s6 4 9 0M3 16c3-4 6-4 9 0s6 4 9 0"/>',
  motionOff: '<path d="M3 9h18M3 16h18"/>',
  view: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>',
  viewOff:
    '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/><path d="M4 20 20 4"/>',
  speaker: '<path d="M4 9v6h4l5 4V5L8 9H4Zm12.5-1a5 5 0 0 1 0 8M19 5a9 9 0 0 1 0 14"/>',
  speakerOff: '<path d="M4 9v6h4l5 4V5L8 9H4Zm13 1 4 4m0-4-4 4"/>',
  upload: '<path d="M12 16V4m-5 5 5-5 5 5M4 15v5h16v-5"/>',
  postpone:
    '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18M8 15.5h7m-2.5-2.5 2.5 2.5-2.5 2.5"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16v4Zm9-13 4 4"/>',
  trash: '<path d="M5 7h14M10 7V5h4v2m-7 0 1 12h8l1-12"/>',
  chat: '<path d="M5 5h14v10H9l-4 4V5Z"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  up: '<path d="m6 15 6-6 6 6"/>',
  plus: '<path d="M12 4v16M4 12h16"/>',
  close: '<path d="m6 6 12 12m0-12L6 18"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  external: '<path d="M14 4h6v6m0-6-9 9M18 14v6H4V6h6"/>',
  next: '<path d="m9 5 7 7-7 7"/>',
  back: '<path d="m15 5-7 7 7 7"/>',
  save: '<path d="M5 4h11l4 4v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>',
  /** The knowledge drop and the skill wedge, for turning one into the other. */
  drop: '<path d="M12 3s6 6.4 6 11a6 6 0 0 1-12 0c0-4.6 6-11 6-11Z"/>',
  wedge: '<path d="M3 8h18a9 9 0 0 1-18 0Zm9 0v9m0-9-6.4 6.4M12 8l6.4 6.4"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  play: '<path d="m7 4 12 8-12 8z"/>',
  pause: '<path d="M8 5v14m8-14v14"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  logout: '<path d="M15 17l5-5-5-5M20 12H9M12 20H5V4h7"/>',
  shield: '<path d="M12 3 5 6v5c0 4.5 3 8.3 7 10 4-1.7 7-5.5 7-10V6Z"/><path d="m9 12 2 2 4-4"/>',
} as const;

export type IconName = keyof typeof GLYPHS;

export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return (
    <svg
      className="ic"
      aria-hidden="true"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      style={{ ["--icon-size" as string]: `${size}px` }}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.65}
      strokeLinecap="round"
      strokeLinejoin="round"
      // Constant markup from the design kit above; nothing user-provided reaches it.
      dangerouslySetInnerHTML={{ __html: GLYPHS[name] }}
    />
  );
}
