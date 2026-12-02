export const $ = (q, el = document) => el.querySelector(q);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
export function shuffle(a) { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }
export function download(name, text, type = 'application/json') {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/** Tabs that show one panel at a time, so long pages become short ones. */
export const tabsHtml = (tabs, on = 0, label = 'Sections') => `<div class="tabbar" role="tablist" aria-label="${label}">${tabs.map(([id, name], i) => `<button type="button" role="tab" class="tab ${i === on ? 'on' : ''}" data-tab="${id}" aria-selected="${i === on}">${name}</button>`).join('')}</div>`;
export const panelHtml = (id, body, on = false) => `<div class="tabpanel" data-panel="${id}" role="tabpanel" ${on ? '' : 'hidden'}>${body}</div>`;
export function wireTabs(root, onChange = () => {}) {
  const show = (id) => {
    root.querySelectorAll('.tabbar [data-tab]').forEach((b) => { const on = b.dataset.tab === id; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    root.querySelectorAll('.tabpanel').forEach((p) => { p.hidden = p.dataset.panel !== id; });
    onChange(id);
  };
  root.querySelectorAll('.tabbar [data-tab]').forEach((b) => { b.onclick = () => show(b.dataset.tab); });
  return show;
}
