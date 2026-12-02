// The Today dashboard: figures from the learner's own progress, and a few things to play with.
import { UNITS, LESSON_LIST } from './content.js';
import * as S from './store.js';
import { weekCount } from './personal.js';
import { GLOSSARY } from './library.js';
import { TIMELINE, ERAS, THEME_PHOTOS } from './galleries.js';
import { commonsSrc, commonsPage } from './daily.js';
import { colourOfDay } from './colours.js';
import { $, h, esc } from './util.js';

export const XP_PER_LEVEL = 100;
const TITLES = ['Beginner', 'Observer', 'Framer', 'Light seeker', 'Storyteller', 'Darkroom hand'];
export const level = (xp) => { const n = Math.floor(xp / XP_PER_LEVEL); return { n: n + 1, title: TITLES[Math.min(n, TITLES.length - 1)], into: xp % XP_PER_LEVEL }; };

/** Today's play record; a new day starts empty. */
export function playToday(state, now = Date.now()) {
  const day = S.dayKey(now);
  if (state.play?.day !== day) state.play = { day, found: [], quiz: 0 };
  return state.play;
}
export function quests(state, now = Date.now()) {
  const day = S.dayKey(now), play = state.play?.day === day ? state.play : { found: [], quiz: 0 };
  return [
    ['Finish a lesson', Object.values(state.doneAt || {}).some((t) => S.dayKey(t) === day), '#path'],
    ['Get a quiz question right', play.quiz > 0, ''],
    ['Spot two of today’s colours', play.found.length >= 2, ''],
  ];
}
export function badges(state, now = Date.now()) {
  const done = LESSON_LIST.filter((l) => state.done[l.id]).length, best = Math.max(S.longestStreak(state), S.streak(state, now));
  return [
    ['First frame', 'Finish a lesson', done >= 1], ['Ten down', 'Finish ten lessons', done >= 10],
    ['Chapter closed', 'Finish every lesson in a chapter', UNITS.some((u) => u.lessons.every((l) => state.done[l.id]))],
    ['Three in a row', 'Practise three days running', best >= 3], ['Full week', 'Practise seven days running', best >= 7],
    ['Passed', 'Pass a photo assignment', UNITS.some((u) => S.passedWork(state, u.id))],
    ['Whole course', 'Finish every lesson', done === LESSON_LIST.length],
  ];
}
/** The last `weeks` weeks of points, Monday first, ending with the current week. */
export function heat(state, weeks = 12, now = Date.now()) {
  const today = new Date(now); today.setHours(12, 0, 0, 0);
  const start = new Date(today); start.setDate(today.getDate() - ((today.getDay() + 6) % 7) - 7 * (weeks - 1));
  return Array.from({ length: weeks * 7 }, (_, i) => {
    const d = new Date(start); d.setDate(start.getDate() + i);
    const key = S.dayKey(d);
    return { key, points: state.days[key] || 0, future: d > today };
  });
}
/** A glossary question: one term, three meanings, one of them right. */
export function quizQuestion(n) {
  const len = GLOSSARY.length, at = ((n % len) + len) % len, [term, answer] = GLOSSARY[at];
  const others = [];
  for (let step = 7; others.length < 2; step += 5) { const [, d] = GLOSSARY[(at + step) % len]; if (d !== answer && !others.includes(d)) others.push(d); }
  const options = [...others]; options.splice(at % 3, 0, answer);
  return { term, options, answer };
}
export const DICE = [
  ['Subject', ['a pair of shoes', 'a doorway', 'someone’s hands', 'a drink', 'a plant', 'a bicycle', 'stairs', 'a window', 'your breakfast', 'a stranger’s shadow']],
  ['Light', ['soft window light', 'hard sun', 'back light', 'side light', 'one lamp', 'open shade', 'golden hour', 'neon or signs']],
  ['Twist', ['from ground level', 'from directly above', 'with lots of empty space', 'filling the whole frame', 'in black and white', 'through glass', 'with one red thing', 'as a set of three']],
];
export const roll = (random = Math.random) => DICE.map(([name, list]) => [name, list[Math.floor(random() * list.length)]]);

const ring = (value, total, big, label, colour, extra = '') => `<div class="ring" style="--p:${total ? Math.min(100, value / total * 100) : 0};--g:${colour}">
  <div class="dial"><b>${big}</b></div><span>${label}</span>${extra}</div>`;

export function ringRow(state) {
  const done = LESSON_LIST.filter((l) => state.done[l.id]).length, passed = UNITS.filter((u) => S.passedWork(state, u.id)).length;
  const week = weekCount(state);
  const streak = S.streak(state), goal = S.MILESTONES.find((m) => m > streak) || streak, lv = level(state.xp);
  return (target) => `<div class="figures rings">
    ${ring(week, target, `${week}<small>/${target}</small>`, 'lessons this week', '#2f6fed')}
    ${ring(done, LESSON_LIST.length, `${done}<small>/${LESSON_LIST.length}</small>`, 'lessons complete', '#c9953f')}
    ${ring(passed, UNITS.length, `${passed}<small>/${UNITS.length}</small>`, 'photo assignments', '#5f9e7a')}
    ${ring(streak, goal, `${streak}`, `<a href="#streak">day${streak === 1 ? '' : 's'} in a row</a>`, '#e0743a', `<em>next mark: ${goal}</em>`)}
    ${ring(lv.into, XP_PER_LEVEL, `${lv.n}`, `level · ${lv.title}`, '#8b90d6', `<em>${XP_PER_LEVEL - lv.into} XP to go</em>`)}
  </div>`;
}

export const playDeck = () => {
  const c = colourOfDay();
  return `<section class="deck" aria-label="Play and discover">
    <article class="tile quests" style="--g:#2f6fed"><h2>Today’s quests</h2><ul></ul><p class="cheer" aria-live="polite"></p></article>
    <article class="tile hunt" style="--g:${c.colours[0][1]}"><h2>Colour hunt: ${c.name}</h2><p class="muted">Tap a colour when you spot it around you.</p>
      <div class="chipsrow">${c.colours.map(([n, hex]) => `<button type="button" data-hex="${hex}" aria-pressed="false" style="--c:${hex}"><i></i><span>${n}</span></button>`).join('')}</div>
      <div class="thumbs">${(THEME_PHOTOS[c.name] || []).slice(0, 4).map(([f]) => `<a class="shot" href="#library/colour" aria-label="See ${esc(c.name)} photographs"><img src="${commonsSrc(f, 250)}" alt="" loading="lazy" onerror="this.closest('.shot').classList.add('missing')"></a>`).join('')}</div></article>
    <article class="tile quiz" style="--g:#c9953f"><h2>Quick quiz</h2><p class="term"></p><div class="answers"></div><p class="result" aria-live="polite"></p><button class="btn" type="button" data-next>Next word</button></article>
    <article class="tile dice" style="--g:#5f9e7a"><h2>Shot dice</h2><p class="muted">Stuck for something to shoot? Roll.</p><dl aria-live="polite"></dl><button class="btn accent" type="button" data-roll>Roll the dice</button></article>
    <details class="fold more"><summary class="label">History, activity and badges</summary><div class="deck deckin">
    <article class="tile machine wide" style="--g:#8b90d6"><h2>Time machine</h2><label class="sr" for="when">Move through photography history</label><input id="when" type="range" min="0" max="${TIMELINE.length - 1}" step="1"><div class="then" aria-live="polite"></div><a class="more" href="#library/history">Full timeline</a></article>
    <article class="tile activity wide" style="--g:#4f93c4"><h2>Your last twelve weeks</h2><div class="heat"></div><p class="muted daynote" aria-live="polite">Tap a square to see that day.</p></article>
    <article class="tile awards wide" style="--g:#c06c9d"><h2>Badges</h2><ul></ul></article>
    </div></details>
  </section>`;
};

export function wireDeck(root, { state, persist, start = Math.floor(Date.now() / S.DAY) }) {
  const deck = $('.deck', root), play = playToday(state);
  const drawQuests = () => {
    const list = quests(state), n = list.filter((q) => q[1]).length;
    $('.quests ul', deck).innerHTML = list.map(([t, ok, href]) => `<li class="${ok ? 'ok' : ''}"><i aria-hidden="true">${ok ? '✓' : ''}</i>${href && !ok ? `<a href="${href}">${t}</a>` : t}<span class="sr">${ok ? ', done' : ', not done'}</span></li>`).join('');
    $('.cheer', deck).textContent = n === list.length ? 'All three done. Lovely work.' : `${n} of ${list.length} done`;
  };
  const badgeList = () => { $('.awards ul', deck).innerHTML = badges(state).map(([name, how, got]) => `<li class="${got ? 'got' : ''}"><i aria-hidden="true">${got ? '★' : '☆'}</i><b>${name}</b><small>${got ? 'Earned' : how}</small></li>`).join(''); };

  deck.querySelectorAll('[data-hex]').forEach((b) => {
    b.setAttribute('aria-pressed', String(play.found.includes(b.dataset.hex)));
    b.onclick = () => {
      const p = playToday(state), hex = b.dataset.hex;
      p.found = p.found.includes(hex) ? p.found.filter((x) => x !== hex) : [...p.found, hex];
      b.setAttribute('aria-pressed', String(p.found.includes(hex))); persist(); drawQuests();
    };
  });

  let n = start;
  const ask = () => {
    const q = quizQuestion(n);
    $('.term', deck).textContent = `What is “${q.term}”?`; $('.result', deck).textContent = '';
    $('.answers', deck).replaceChildren(...q.options.map((o) => {
      const b = h(`<button type="button">${esc(o)}</button>`);
      b.onclick = () => {
        const right = o === q.answer;
        $('.answers', deck).querySelectorAll('button').forEach((x) => { x.disabled = true; if (x.textContent === q.answer) x.classList.add('right'); });
        if (!right) b.classList.add('wrong'); else { playToday(state).quiz++; persist(); drawQuests(); }
        $('.result', deck).textContent = right ? 'Correct!' : 'Not that one. The right answer is outlined in green.';
      };
      return b;
    }));
  };
  $('[data-next]', deck).onclick = () => { n++; ask(); };

  const show = (parts) => { $('.dice dl', deck).innerHTML = parts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join(''); };
  $('[data-roll]', deck).onclick = () => { show(roll()); const dl = $('.dice dl', deck); dl.classList.remove('spin'); void dl.offsetWidth; dl.classList.add('spin'); };

  const when = $('#when', deck);
  const travel = () => {
    const [year, title, what, extra, era, file, author, licence, note] = TIMELINE[+when.value];
    when.setAttribute('aria-valuetext', `${year}: ${title}`);
    $('.then', deck).innerHTML = `${file ? `<figure><div class="shot"><img src="${commonsSrc(file, 500)}" alt="${esc(note)}" onerror="this.closest('.shot').classList.add('missing')"></div><figcaption><a href="${commonsPage(file)}" target="_blank" rel="noopener">${esc(author)} · ${licence}</a></figcaption></figure>` : '<div class="pixels" role="img" aria-label="Large square pixels"><b>0.01</b><span>megapixels</span></div>'}
      <div><p class="year" style="--g:${ERAS[era][1]}">${year}</p><h3>${title}</h3><p>${what}</p><p class="muted">${extra}</p></div>`;
  };
  when.value = start % TIMELINE.length; when.oninput = travel;

  const cells = heat(state), box = $('.heat', deck);
  box.innerHTML = cells.map((c) => `<button type="button" data-day="${c.key}" data-points="${c.points}" class="${c.future ? 'future' : c.points ? (c.points >= 40 ? 'h3' : c.points >= 20 ? 'h2' : 'h1') : ''}" ${c.future ? 'disabled' : ''} aria-label="${c.key}: ${c.points} XP"></button>`).join('');
  box.onclick = (e) => {
    const b = e.target.closest('[data-day]'); if (!b) return;
    $('.daynote', deck).textContent = `${new Date(`${b.dataset.day}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}: ${+b.dataset.points ? `${b.dataset.points} XP earned` : 'no practice'}`;
  };

  drawQuests(); badgeList(); ask(); show(roll()); travel();
}
