// Light or dark. Loaded in <head> so the right theme is set before the page paints.
(() => {
  const KEY = 'shutterpath.theme', root = document.documentElement, system = matchMedia('(prefers-color-scheme: dark)');
  const saved = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
  const label = () => document.querySelectorAll('.theme').forEach((b) => {
    const dark = root.dataset.theme === 'dark', text = dark ? 'Switch to light mode' : 'Switch to dark mode';
    b.textContent = dark ? '☀' : '☾'; b.title = text; b.setAttribute('aria-label', text);
  });
  const apply = (theme) => {
    root.dataset.theme = theme;
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', theme === 'dark' ? '#071a30' : '#004e98');
    label();
  };
  apply(saved() || (system.matches ? 'dark' : 'light'));
  system.addEventListener('change', (e) => { if (!saved()) apply(e.matches ? 'dark' : 'light'); });
  document.addEventListener('click', (e) => {
    if (!e.target.closest?.('.theme')) return;
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(KEY, next); } catch { /* still switches for this visit */ }
    apply(next);
  });
  // buttons are drawn after this script runs
  new MutationObserver(() => { if (document.querySelector('.theme:empty')) label(); }).observe(root, { childList: true, subtree: true });
})();
