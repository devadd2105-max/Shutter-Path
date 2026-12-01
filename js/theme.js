// Light or dark. Loaded in <head> so the right theme is set before the page paints.
(() => {
  const KEY = 'shutterpath.theme', root = document.documentElement;
  const line = (d) => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true">${d}</svg>`;
  const SUN = line('<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>'), MOON = line('<path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z"/>');
  const saved = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
  const label = () => document.querySelectorAll('.theme').forEach((b) => {
    const dark = root.dataset.theme === 'dark', text = dark ? 'Switch to light mode' : 'Switch to dark mode';
    b.innerHTML = dark ? SUN : MOON; b.title = text; b.setAttribute('aria-label', text);
  });
  const apply = (theme) => {
    root.dataset.theme = theme;
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', theme === 'dark' ? '#161618' : '#f4f2ee');
    label();
  };
  apply(saved() || 'dark'); // the darkroom, unless the visitor turns the lights on
  document.addEventListener('click', (e) => {
    if (!e.target.closest?.('.theme')) return;
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(KEY, next); } catch { /* still switches for this visit */ }
    apply(next);
  });
  // buttons are drawn after this script runs
  new MutationObserver(() => { if (document.querySelector('.theme:empty')) label(); }).observe(root, { childList: true, subtree: true });
})();
