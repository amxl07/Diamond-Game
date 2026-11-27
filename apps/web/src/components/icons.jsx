// Line icons for navigation, 24px grid, drawn in currentColor.
const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' };
const I = ({ children }) => <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" {...P}>{children}</svg>;
export const icons = {
  home: <I><path d="M3 11l9-7 9 7" /><path d="M5 10v10h14V10" /></I>,
  steps: <I><path d="M4 6h3M4 12h3M4 18h3" /><path d="M10 6h10M10 12h10M10 18h10" /></I>,
  npr: <I><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></I>,
  board: <I><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z" /><path d="M7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3" /></I>,
  profile: <I><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></I>,
  queue: <I><path d="M4 13l2-8h12l2 8v6H4z" /><path d="M4 13h5l1 2h4l1-2h5" /></I>,
  members: <I><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 10h18M9 10v10" /></I>,
  reports: <I><path d="M4 4v16h16" /><path d="M8 15l3-4 3 2 4-6" /></I>,
  witness: <I><path d="M5 12l4 4 10-10" /></I>,
  people: <I><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" /><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 20a6.5 6.5 0 0 0-2.5-5.2" /></I>,
  file: <I><path d="M6 3h8l4 4v14H6z" /><path d="M14 3v4h4M9 13h6M9 17h6" /></I>,
  shield: <I><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /></I>,
  settings: <I><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1" /></I>,
  audit: <I><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></I>,
  more: <I><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></I>
};
