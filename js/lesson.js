import { simulator, PICS, thirdsHit, tapScene } from './sims.js';
import { ICONS } from './icons.js';
import { $, h, esc, shuffle } from './util.js';

/**
 * Plays a list of exercises. A wrong answer comes back at the end until it is answered correctly.
 * opts: { title, onAnswer(ex, ok), onDone({firstTry, total}), onQuit() }
 */
export function play(root, exercises, opts) {
  const queue = exercises.map((e) => ({ ...e })), total = queue.filter((e) => e.t !== 'info').length;
  let done = 0, firstTry = 0; const count = queue.length;
  const next = () => {
    const ex = queue.shift();
    if (!ex) return opts.onDone({ firstTry, total });
    render(ex);
  };
  function render(ex) {
    root.innerHTML = `<div class="player"><div class="ptop"><button class="x" aria-label="Leave lesson">${ICONS.close}</button><span class="mono">${esc(opts.title || '')}</span><span class="mono">${Math.min(done + 1, count)} / ${count}</span></div><div class="prog" role="progressbar" aria-valuemin="0" aria-valuemax="${count}" aria-valuenow="${done}"><i style="width:${done / count * 100}%"></i></div>${opts.aside ? `<p class="lessonbar">${opts.aside}</p>` : ''}
    <div class="stage"></div><div class="foot"><div class="fb" aria-live="polite"></div><button class="btn primary" id="go" disabled>Check</button></div></div>`;
    $('.x', root).onclick = opts.onQuit;
    const stage = $('.stage', root), go = $('#go', root), fb = $('.fb', root);
    let check = () => true, answerText = '';
    const ready = (v = true) => { go.disabled = !v; };
    const choices = (list, correct, render_) => {
      let sel = null; const box = h('<div class="choices"></div>');
      for (const c of list) { const b = h(`<button class="choice">${render_(c)}</button>`); b.onclick = () => { sel = c; box.querySelectorAll('.choice').forEach((x) => x.classList.toggle('sel', x === b)); ready(); }; box.append(b); }
      stage.append(box); check = () => sel === correct;
    };
    if (ex.t === 'info') {
      stage.append(h(`<div class="card teach"><p class="kicker">Read</p><h2>${esc(ex.title)}</h2><p>${esc(ex.text)}</p></div>`));
      go.textContent = 'Continue'; ready(); go.onclick = () => { done++; next(); }; go.focus(); return;
    }
    stage.append(h(`<h2 class="q">${esc(ex.t === 'tf' ? 'True or false?' : ex.q)}</h2>`));
    if (ex.t === 'tf') { stage.append(h(`<p class="statement">${esc(ex.q)}</p>`)); choices([true, false], ex.a, (v) => (v ? 'True' : 'False')); answerText = ex.a ? 'True' : 'False'; }
    else if (ex.t === 'mc') { choices(shuffle([ex.a, ...ex.wrong]), ex.a, esc); answerText = ex.a; }
    else if (ex.t === 'pick') { choices(shuffle([ex.a, ...ex.wrong]), ex.a, (k) => PICS[k]); stage.lastChild.classList.add('pics'); stage.lastChild.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-label', `Frame ${i + 1}`)); }
    else if (ex.t === 'tap') {
      let at = null; const box = h(`<div class="tapbox" tabindex="0" role="button" aria-label="Tap inside the frame. Keyboard: arrow keys move the marker.">${tapScene}<i class="dot" hidden></i></div>`); stage.append(box);
      const set = (x, y) => { at = [Math.min(1, Math.max(0, x)), Math.min(1, Math.max(0, y))]; const d = $('.dot', box); d.hidden = false; d.style.left = at[0] * 100 + '%'; d.style.top = at[1] * 100 + '%'; ready(); };
      box.onclick = (e) => { const r = box.getBoundingClientRect(); set((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); };
      box.onkeydown = (e) => { const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (m) { e.preventDefault(); const p = at || [0.5, 0.5]; set(p[0] + m[0] / 12, p[1] + m[1] / 12); } };
      check = () => { box.classList.add('grid'); return thirdsHit(...at); };
    } else if (ex.t === 'order') {
      const picked = [], out = h('<ol class="picked"></ol>'), bank = h('<div class="bank"></div>'); stage.append(h('<p class="muted">Tap in order. Tap a chosen item to remove it.</p>'), out, bank);
      const redraw = () => {
        out.innerHTML = ''; bank.innerHTML = '';
        picked.forEach((v, i) => { const li = h(`<li><button class="chip">${esc(v)}</button></li>`); li.firstChild.onclick = () => { picked.splice(i, 1); redraw(); }; out.append(li); });
        for (const v of mixed) if (!picked.includes(v)) { const b = h(`<button class="chip">${esc(v)}</button>`); b.onclick = () => { picked.push(v); redraw(); }; bank.append(b); }
        ready(picked.length === ex.items.length);
      };
      let mixed = shuffle(ex.items); if (mixed.join() === ex.items.join()) mixed = [...mixed].reverse();
      redraw(); check = () => picked.join('|') === ex.items.join('|'); answerText = ex.items.join(' → ');
    } else if (ex.t === 'match') {
      const grid = h('<div class="match"><div></div><div></div></div>'); stage.append(grid);
      let left = null, mistakes = 0, found = 0;
      const mk = (text, key, side) => { const b = h(`<button class="choice">${esc(text)}</button>`); b.onclick = () => {
        if (side === 0) { left = { key, b }; grid.children[0].querySelectorAll('.choice').forEach((x) => x.classList.toggle('sel', x === b)); return; }
        if (!left) return;
        if (left.key === key) { for (const x of [b, left.b]) { x.disabled = true; x.classList.remove('sel'); x.classList.add('ok'); } left = null; if (++found === ex.pairs.length) ready(); }
        else { mistakes++; b.classList.add('shake'); setTimeout(() => b.classList.remove('shake'), 400); }
      }; grid.children[side].append(b); };
      shuffle(ex.pairs.map((p, i) => i)).forEach((i) => mk(ex.pairs[i][0], i, 0));
      shuffle(ex.pairs.map((p, i) => i)).forEach((i) => mk(ex.pairs[i][1], i, 1));
      stage.append(h('<p class="muted">Pick one on the left, then its partner on the right.</p>'));
      check = () => mistakes <= 1;
    } else if (ex.t === 'sim') {
      let good = false; stage.append(simulator(ex.goal, (v) => { good = v; })); ready(); check = () => good;
    }
    go.onclick = () => {
      const ok = check();
      stage.classList.add('locked');
      stage.querySelectorAll('button,input').forEach((b) => { b.disabled = true; });
      if (ok) { if (!ex.retry) firstTry++; done++; } else queue.push({ ...ex, retry: true });
      opts.onAnswer(ex, ok);
      fb.className = 'fb ' + (ok ? 'good' : 'bad');
      fb.innerHTML = `<b>${ok ? 'Correct.' : 'Not quite.'}</b> ${!ok && answerText ? `Answer: ${esc(answerText)}. ` : ''}${esc(ex.why || '')}${ex.t === 'match' && !ok ? ' You will see this one again.' : ''}`;
      go.disabled = false; go.textContent = 'Continue'; go.focus();
      go.onclick = next;
    };
  }
  next();
}
