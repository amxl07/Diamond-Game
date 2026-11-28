// Line icons, 24px grid, one stroke weight, drawn in currentColor.
const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' };
const I = ({ children, cls = 'ic' }) => <svg className={cls} viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" {...P}>{children}</svg>;
export const icons = {
  home: <I><path d="M3.5 10.5L12 4l8.5 6.5" /><path d="M5.5 9v11h13V9" /><path d="M10 20v-5h4v5" /></I>,
  steps: <I><path d="M9 6h11M9 12h11M9 18h11" /><circle cx="4.5" cy="6" r="1.2" /><circle cx="4.5" cy="12" r="1.2" /><circle cx="4.5" cy="18" r="1.2" /></I>,
  npr: <I><path d="M4 20V11M10 20V5M16 20v-6M21 20H3" /></I>,
  board: <I><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z" /><path d="M7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3" /></I>,
  profile: <I><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></I>,
  queue: <I><path d="M4 13l2-8h12l2 8v6H4z" /><path d="M4 13h5l1 2h4l1-2h5" /></I>,
  members: <I><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 10h18M9 10v10" /></I>,
  reports: <I><path d="M4 4v16h16" /><path d="M8 15l3-4 3 2 4-6" /></I>,
  witness: <I><path d="M5 12l4 4 10-10" /></I>,
  people: <I><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" /><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 20a6.5 6.5 0 0 0-2.5-5.2" /></I>,
  file: <I><path d="M6 3h8l4 4v14H6z" /><path d="M14 3v4h4M9 13h6M9 17h6" /></I>,
  shield: <I><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /></I>,
  settings: <I><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></I>,
  audit: <I><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></I>,
  more: <I><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></I>,
  check: <I><path d="M5 12.5l4.5 4.5L19 7.5" /></I>,
  x: <I><path d="M6 6l12 12M18 6L6 18" /></I>,
  circle: <I><circle cx="12" cy="12" r="8" /></I>,
  back: <I><path d="M15 18l-6-6 6-6" /></I>,
  next: <I><path d="M9 18l6-6-6-6" /></I>,
  logout: <I><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" /><path d="M10 16l-4-4 4-4M6 12h10" /></I>,
  alert: <I><circle cx="12" cy="12" r="9" /><path d="M12 7.5v5.5M12 16.5h.01" /></I>,
  bell: <I><path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8" /><path d="M10.3 20a2 2 0 0 0 3.4 0" /></I>,
  clock: <I><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></I>,
  award: <I><circle cx="12" cy="9" r="6" /><path d="M8.5 14l-1.5 7 5-3 5 3-1.5-7" /></I>,
  target: <I><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1" /></I>,
  calendar: <I><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4" /></I>,
  ledger: <I><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z" /><path d="M5 17a3 3 0 0 1 3-3h11M9 8h6" /></I>,
  rupee: <I><path d="M7 5h10M7 9h10M13 19L7.5 13H9a4 4 0 0 0 0-8" /></I>,
  upload: <I><path d="M12 16V4M7 9l5-5 5 5" /><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" /></I>
};

// The brand mark: a cut diamond.
export const Mark = ({ size = 20 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round"><path d="M6.5 4h11l4 5.5L12 21 2.5 9.5z" /><path d="M2.5 9.5h19M9 4l3 17 3-17" /></svg>
);
