const svg = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const ICONS = {
  arrow: svg('<path d="M4 12h16M14 6l6 6-6 6"/>'), close: svg('<path d="M6 6l12 12M18 6L6 18"/>'), check: svg('<path d="M4 12.5l5 5L20 7"/>'),
  camera: svg('<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.5"/>'),
};
