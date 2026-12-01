// Business records, invoices and templates. Everything stays in this browser; nothing is sent anywhere.
import { $, esc, download } from './util.js';

const list = (state, key) => ((state.records ||= {})[key] ||= []);
const money = (n) => (+n || 0).toFixed(2);

function recordTool(key, { fields, lead, total }) {
  return (box, { state, persist }) => {
    const draw = () => {
      const rows = (state.records || {})[key] || [];
      box.innerHTML = `<p class="muted">${lead} Saved only on this device.</p>
        <form class="prefs"><div class="row profile">${fields.map(([n, t, type = 'text']) => `<label class="field">${t}<input name="${n}" type="${type}" maxlength="200" ${type === 'number' ? 'step="0.01" min="0"' : ''}></label>`).join('')}</div><button class="btn primary">Add</button></form>
        ${total && rows.length ? `<p class="panel"><b>Total ${money(rows.reduce((a, r) => a + (+r[total] || 0), 0))}</b></p>` : ''}
        <ul class="ticks list">${rows.map((r, i) => `<li class="panel"><label class="tick"><input type="checkbox" data-done="${i}" ${r.done ? 'checked' : ''}> ${fields.map(([n, t]) => (r[n] ? `<span><b>${t}:</b> ${esc(r[n])}</span>` : '')).join(' ')}</label><button type="button" class="btn" data-del="${i}">Remove</button></li>`).join('') || '<li class="muted">Nothing yet.</li>'}</ul>`;
      $('form', box).onsubmit = (e) => {
        e.preventDefault(); const r = Object.fromEntries(new FormData(e.target));
        if (!Object.values(r).some(Boolean)) return;
        list(state, key).push(r); persist(); draw();
      };
    };
    box.onclick = (e) => { const d = e.target.dataset.del; if (d !== undefined && confirm('Remove this entry? This cannot be undone.')) { list(state, key).splice(+d, 1); persist(); draw(); } };
    box.onchange = (e) => { const d = e.target.dataset.done; if (d !== undefined) { list(state, key)[+d].done = e.target.checked; persist(); } };
    draw();
  };
}

export const invoiceTotal = (lines, taxPercent = 0) => { const sub = lines.reduce((a, l) => a + (+l.qty || 0) * (+l.price || 0), 0); return { sub, tax: sub * taxPercent / 100, total: sub * (1 + taxPercent / 100) }; };
export function invoicePage({ from, to, number, date, lines, tax, notes }) {
  const t = invoiceTotal(lines, +tax || 0);
  return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Invoice ${esc(number)}</title><style>body{font:16px sans-serif;max-width:700px;margin:40px auto;padding:0 16px}table{width:100%;border-collapse:collapse}td,th{border-bottom:1px solid #ccc;padding:8px;text-align:right}td:first-child,th:first-child{text-align:left}pre{white-space:pre-wrap;font:inherit}</style>
<h1>Invoice ${esc(number)}</h1><p>${esc(date)}</p><p><b>From</b><br>${esc(from)}</p><p><b>To</b><br>${esc(to)}</p>
<table><tr><th>Item</th><th>Qty</th><th>Price</th><th>Amount</th></tr>${lines.map((l) => `<tr><td>${esc(l.item)}</td><td>${+l.qty || 0}</td><td>${money(l.price)}</td><td>${money((+l.qty || 0) * (+l.price || 0))}</td></tr>`).join('')}
<tr><th colspan="3">Subtotal</th><td>${money(t.sub)}</td></tr><tr><th colspan="3">Tax ${+tax || 0}%</th><td>${money(t.tax)}</td></tr><tr><th colspan="3">Total</th><td><b>${money(t.total)}</b></td></tr></table><pre>${esc(notes)}</pre>`;
}
function invoice(box) {
  const today = new Date().toISOString().slice(0, 10);
  box.innerHTML = `<p class="muted">Fill in, download, then print or save as PDF from your browser. Check what an invoice must contain where you live.</p>
    <form class="prefs"><div class="row profile"><label class="field">From<input name="from"></label><label class="field">To<input name="to"></label><label class="field">Invoice number<input name="number" value="001"></label><label class="field">Date<input name="date" type="date" value="${today}"></label><label class="field">Tax %<input name="tax" type="number" min="0" step="0.1" value="0"></label></div>
    ${[0, 1, 2, 3].map((i) => `<div class="row profile"><label class="field">Item ${i + 1}<input name="item${i}"></label><label class="field">Quantity<input name="qty${i}" type="number" min="0" step="0.5"></label><label class="field">Price<input name="price${i}" type="number" min="0" step="0.01"></label></div>`).join('')}
    <label class="field">Payment terms and notes<input name="notes" value="Payment due within 14 days."></label><p class="panel out" aria-live="polite"></p><button class="btn primary">Download invoice</button></form>`;
  const form = $('form', box);
  const read = () => { const d = Object.fromEntries(new FormData(form)); d.lines = [0, 1, 2, 3].map((i) => ({ item: d[`item${i}`], qty: d[`qty${i}`], price: d[`price${i}`] })).filter((l) => l.item || l.price); return d; };
  const draw = () => { $('.out', box).textContent = `Total: ${money(invoiceTotal(read().lines, +read().tax || 0).total)}`; };
  form.oninput = draw; form.onsubmit = (e) => { e.preventDefault(); download('invoice.html', invoicePage(read()), 'text/html'); }; draw();
}

const DOCS = {
  'Shoot agreement': 'PHOTOGRAPHY AGREEMENT (draft for checking)\nPhotographer:\nClient:\nDate, time, place:\nWhat is included:\nFee, deposit, due dates:\nCancellation and rescheduling:\nDelivery date and format:\nCopyright owner:\nLicence to client (use, place, duration):\nMay the photographer show these pictures? yes / no\nSignatures and date:\n',
  'Model release': 'MODEL RELEASE (draft for checking)\nName of person photographed:\nIf under age, parent or guardian:\nShoot date and place:\nWhere the pictures may be used:\nFor how long:\nCommercial use? yes / no\nAnything excluded:\nSignature of person or guardian and date:\n',
  'Property release': 'PROPERTY RELEASE (draft for checking)\nProperty and address:\nOwner or authorised person:\nPermitted uses:\nDuration:\nSignature and date:\n',
  'Enquiry reply': 'Hello,\nThank you for asking about photography for [event]. I am available on [date]. Could you tell me how long you need me, how the pictures will be used and your delivery deadline? I will then send a written quote.\n',
  'Delivery message': 'Hello,\nYour pictures are ready: [link]. The licence we agreed is [use and duration]. The link is open until [date], so please download and back up your copies.\n',
  'Payment reminder': 'Hello,\nA friendly reminder that invoice [number] for [amount] was due on [date]. Please tell me if there is any problem with it.\n',
  'Feedback request': 'Hello,\nWhat did you like, and what would you change? May I quote your answer? Replying "no" is completely fine.\n',
};
function documents(box) {
  box.innerHTML = `<p class="panel">Starting drafts, not legal advice. Have contracts and releases checked by someone qualified where you work.</p>
    <label class="field">Template<select data-doc>${Object.keys(DOCS).map((k) => `<option>${k}</option>`).join('')}</select></label><textarea class="template" rows="14" aria-label="Template text"></textarea><button type="button" class="btn" data-dl>Download as text</button>`;
  const sel = $('select', box), area = $('textarea', box), show = () => { area.value = DOCS[sel.value]; };
  sel.onchange = show; $('[data-dl]', box).onclick = () => download(`${sel.value.toLowerCase().replace(/\s+/g, '-')}.txt`, area.value, 'text/plain'); show();
}

export function ledger(state) {
  const r = state.records || {}, sum = (k) => (r[k] || []).reduce((a, x) => a + (+x.amount || 0), 0);
  const income = sum('income'), expenses = sum('expenses');
  return { income, expenses, profit: income - expenses, clients: (r.clients || []).length, owed: (r.income || []).filter((x) => !x.done).reduce((a, x) => a + (+x.amount || 0), 0), toDeliver: (r.delivery || []).filter((x) => !x.done).length };
}
function business(box, { state }) {
  const l = ledger(state);
  box.innerHTML = `<p class="muted">Totals from your own records. Not accounting or tax software.</p><dl class="stats panel">
    <div><dt>Income recorded</dt><dd>${money(l.income)}</dd></div><div><dt>Not yet marked paid</dt><dd>${money(l.owed)}</dd></div><div><dt>Expenses</dt><dd>${money(l.expenses)}</dd></div><div><dt>Profit</dt><dd>${money(l.profit)}</dd></div><div><dt>Clients</dt><dd>${l.clients}</dd></div><div><dt>Deliveries open</dt><dd>${l.toDeliver}</dd></div></dl>
    <div class="row"><a class="btn" href="#work/income">Income</a><a class="btn" href="#work/expenses">Expenses</a><a class="btn" href="#work/clients">Clients</a><a class="btn" href="#work/delivery">Deliveries</a></div>`;
}

const make = (id, name, blurb, colour, render) => ({ id, name, blurb, colour, render, lessons: ['u7l3'] });
const rec = (id, name, blurb, colour, spec) => make(id, name, blurb, colour, recordTool(id, spec));
export const BUSINESS = [
  make('business', 'Business dashboard', 'Income, costs and open jobs.', '#d25555', business),
  rec('clients', 'Clients', 'Who you work with and where each job stands.', '#c9953f', { lead: 'Only keep details the person agreed to give you. Tick when the job is closed.', fields: [['name', 'Client'], ['job', 'Job'], ['status', 'Status'], ['date', 'Shoot date', 'date']] }),
  rec('income', 'Income', 'What you billed and what was paid.', '#5f9e7a', { lead: 'Tick an entry once it is paid.', total: 'amount', fields: [['date', 'Date', 'date'], ['what', 'For'], ['amount', 'Amount', 'number']] }),
  make('invoice', 'Invoice generator', 'A printable invoice.', '#8b90d6', invoice),
  rec('expenses', 'Expenses', 'Track what the work costs.', '#e2733b', { lead: 'Keep the receipts too.', total: 'amount', fields: [['date', 'Date', 'date'], ['what', 'Item'], ['amount', 'Amount', 'number']] }),
  rec('rentals', 'Rental records', 'What you hired and when it goes back.', '#4f93c4', { lead: 'Tick when returned.', total: 'amount', fields: [['item', 'Item'], ['from', 'Collected', 'date'], ['due', 'Return by', 'date'], ['amount', 'Cost', 'number']] }),
  rec('delivery', 'Delivery checklist', 'Cull, edit, export, back up, send.', '#c06c9d', { lead: 'Add one line per step per job; tick when done.', fields: [['job', 'Job'], ['step', 'Step'], ['due', 'Due', 'date']] }),
  rec('galleries', 'Client galleries', 'Where each gallery lives and when it expires.', '#d25555', { lead: 'Record links to galleries hosted elsewhere. Tick when the client has downloaded.', fields: [['job', 'Job'], ['link', 'Gallery link'], ['expires', 'Expires', 'date']] }),
  rec('licences', 'Licensing tracker', 'Who may use which picture, until when.', '#c9953f', { lead: 'Tick when a licence has ended.', fields: [['picture', 'Picture or set'], ['who', 'Licensee'], ['use', 'Permitted use'], ['until', 'Until', 'date']] }),
  rec('feedback', 'Client feedback', 'What clients told you.', '#5f9e7a', { lead: 'Quote only with permission.', fields: [['who', 'From'], ['said', 'Comment'], ['next', 'What you will change']] }),
  rec('marketing', 'Marketing and social calendar', 'Plan what to post and where.', '#8b90d6', { lead: 'Ask people before posting them. Tick when posted.', fields: [['date', 'Date', 'date'], ['where', 'Platform'], ['what', 'Post']] }),
  rec('applications', 'Job applications', 'Roles you have applied for.', '#e2733b', { lead: 'Tick when you get an answer. Export your portfolio from Create.', fields: [['role', 'Role'], ['org', 'Organisation'], ['date', 'Sent', 'date'], ['next', 'Next step']] }),
  make('documents', 'Contracts, releases and messages', 'Editable drafts.', '#4f93c4', documents),
];
export const EDIT_RECORDS = [
  rec('editlog', 'Editing history and versions', 'What you changed in each version.', '#4f93c4', { lead: 'Log each version so you can get back to it.', fields: [['picture', 'Picture'], ['version', 'Version'], ['app', 'Editor'], ['changes', 'What changed']] }),
  rec('presets', 'My recipes and presets', 'Your own looks, written down.', '#c06c9d', { lead: 'Write the steps so you can repeat the look in any editor.', fields: [['name', 'Name'], ['steps', 'Steps'], ['best', 'Works best for']] }),
];
