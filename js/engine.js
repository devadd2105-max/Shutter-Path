// The personalisation engine. Everything the app knows about a learner is read here, and nowhere else:
// profile (told by them), evidence (quiz answers, games, lessons, photos) and what follows from both.
// Pure functions, so every recommendation can be tested and explained. This is rules, not AI.
import { UNITS, LESSON_LIST } from './content.js';

export const SKILLS = [ // id, name, lessons, tools to practise with
  { id: 'camera', name: 'Camera handling', lessons: ['u1l1', 'u1l2', 'u1l4'], tools: ['explore/camera'] },
  { id: 'focus', name: 'Focus', lessons: ['u1l3', 'm3a', 'm3b'], tools: ['explore/stacking', 'explore/spot'] },
  { id: 'depth', name: 'Aperture and depth', lessons: ['u2l1', 'u5l2'], tools: ['explore/bokeh', 'explore/diffraction'] },
  { id: 'motion', name: 'Shutter and motion', lessons: ['u2l2', 'u6l2', 'm6a', 'm6b'], tools: ['explore/shutter', 'explore/rolling'] },
  { id: 'exposure', name: 'Exposure and ISO', lessons: ['u2l3', 'u2l4', 'u2l5'], tools: ['explore/camera', 'explore/rescue', 'explore/histogram'] },
  { id: 'composition', name: 'Composition', lessons: ['u3l1', 'u3l2', 'u3l3', 'u3l4', 'm5a'], tools: ['studio/crop', 'edit/overlay', 'explore/distraction'] },
  { id: 'light', name: 'Light', lessons: ['u4l1', 'u4l4', 'u7l1', 'm4a'], tools: ['explore/lighting', 'explore/lightspot', 'explore/flash'] },
  { id: 'colour', name: 'Colour', lessons: ['u4l2', 'u4l3', 'm8a'], tools: ['explore/white', 'edit/isolate'] },
  { id: 'lenses', name: 'Lenses and kit', lessons: ['u5l1', 'u5l3', 'u5l4', 'm10a', 'm10b', 'm10c'], tools: ['explore/focal', 'explore/lensid', 'explore/faults'] },
  { id: 'genres', name: 'Genre craft', lessons: ['u6l1', 'u6l3', 'u6l4', 'm7a', 'm7b', 'm7c', 'm7d', 'm7e'], tools: ['explore/decisions'] },
  { id: 'editing', name: 'Editing', lessons: ['u7l2', 'm9a', 'm9b'], tools: ['studio/edit', 'edit/curves'] },
  { id: 'story', name: 'Story and ethics', lessons: ['u7l3', 'u7l4', 'm11a', 'm11b', 'm12a', 'm12b', 'm12c'], tools: ['create/storyboard', 'explore/decisions'] },
];
export const skillById = (id) => SKILLS.find((s) => s.id === id);
export const skillOfLesson = (lid) => SKILLS.find((s) => s.lessons.includes(lid))?.id;

export const EXPERIENCE = ['beginner', 'intermediate', 'advanced', 'professional'];
export const INTERESTS = ['portrait', 'street', 'landscape', 'sport', 'wildlife', 'macro', 'architecture', 'night', 'food', 'events'];
export const STYLES = ['candid', 'cinematic', 'documentary', 'artistic', 'minimal'];
export const EDITORS = ['Lightroom', 'Photoshop', 'Snapseed', 'Capture One', 'Darktable', 'Phone gallery app', 'None yet'];
export const LEARNING = [['visual', 'Show me'], ['practical', 'Send me out shooting'], ['theory', 'Explain it to me'], ['interactive', 'Let me play']];
export const BRANDS = ['Phone', 'Canon', 'Sony', 'Nikon', 'Fujifilm', 'Panasonic', 'OM System', 'Leica', 'Pentax', 'Other'];
export const EXTRAS = ['tripod', 'flash', 'reflector', 'filters'];
const GENRE_LESSONS = { portrait: ['u6l1', 'u4l1', 'u4l4', 'u2l1'], events: ['u6l1', 'u7l1', 'u7l3'], street: ['u6l2', 'u7l3', 'u3l3'], sport: ['u6l2', 'u2l2'], wildlife: ['u6l2', 'u5l1', 'u2l2'], landscape: ['u6l3', 'u5l4', 'u3l2'], macro: ['u6l3', 'u5l2'], architecture: ['u3l2', 'u3l3', 'u5l1'], night: ['u2l3', 'u5l4', 'u4l2'], food: ['u6l4', 'u4l1', 'u4l3'] };
const START = { beginner: 0, intermediate: 2, advanced: 4, professional: 6 };

export const emptyProfile = () => ({ experience: 'beginner', cameras: [], lenses: [], extras: [], interests: [], styles: [], editors: [], goals: [], learning: 'visual', minutes: 60, ambition: '' });
/** The learner's profile, with sensible defaults and anything they told the older four-question form. */
export function profile(state) {
  if (state.profile) return { ...emptyProfile(), ...state.profile };
  const p = state.prefs || {};
  return { ...emptyProfile(), experience: { new: 'beginner', some: 'intermediate', confident: 'advanced' }[p.level] || 'beginner', interests: p.genres || [], minutes: p.minutes || 60 };
}
/** Saves the profile and keeps the older plan settings in step with it. */
export function saveProfile(state, p) {
  state.profile = { ...emptyProfile(), ...p };
  const level = { beginner: 'new', intermediate: 'some', advanced: 'confident', professional: 'confident' }[state.profile.experience];
  state.prefs = { level, gear: state.profile.cameras.some((c) => c.brand !== 'Phone') ? 'camera' : 'phone', minutes: state.profile.minutes, genres: state.profile.interests };
}

/* ------------------------------------------------------------ evidence */
export const tracking = (state) => state.track !== false;
/** One answered question or game round. Time spent is never treated as evidence of skill. */
export function record(state, skill, ok, now = Date.now()) {
  if (!tracking(state) || !skillById(skill)) return;
  const s = ((state.stats ||= {})[skill] ||= { right: 0, wrong: 0, recent: [], at: 0 });
  s[ok ? 'right' : 'wrong']++; s.recent = [...s.recent, ok ? 1 : 0].slice(-10); s.at = now;
}
export function competency(state, id) {
  const skill = skillById(id), done = skill.lessons.filter((l) => state.done?.[l]).length, share = done / skill.lessons.length;
  const s = state.stats?.[id], n = s ? s.recent.length : 0, accuracy = n ? s.recent.reduce((a, b) => a + b, 0) / n : null;
  let level = 'new';
  if (done || n) level = 'learning';
  if (share === 1 || (n >= 4 && accuracy >= 0.7)) level = 'practising';
  if (share === 1 && (accuracy === null || accuracy >= 0.7) && n >= 4) level = 'secure';
  if (share === 1 && n >= 8 && accuracy >= 0.9) level = 'mastered';
  const weak = n >= 3 && accuracy < 0.7;
  if (weak) level = 'learning';
  const score = Math.round(100 * (accuracy === null ? share * 0.6 : share * 0.45 + accuracy * Math.min(1, n / 8) * 0.55));
  return { id, name: skill.name, level, weak, accuracy, answers: n, done, total: skill.lessons.length, score };
}
export const allSkills = (state) => SKILLS.map((s) => competency(state, s.id));
export const weaknesses = (state) => allSkills(state).filter((c) => c.weak).sort((a, b) => a.accuracy - b.accuracy);
export const mastered = (state) => allSkills(state).filter((c) => c.level === 'mastered');
/** Skills worth stretching next: lessons done, no weakness, not yet mastered. */
export const ready = (state) => allSkills(state).filter((c) => !c.weak && c.done === c.total && c.level !== 'mastered');
/** Skills not touched for three weeks that have been practised before. */
export const stale = (state, now = Date.now()) => allSkills(state).filter((c) => { const s = state.stats?.[c.id]; return s?.at && c.level !== 'mastered' && now - s.at > 21 * 86400000; });

/* ------------------------------------------------------- learning path */
/** Lessons still worth doing, best first, each with the reason it is there. */
export function pathway(state) {
  const p = profile(state), weak = new Set(weaknesses(state).map((w) => w.id)), solid = new Set(mastered(state).map((m) => m.id)), start = START[p.experience];
  return LESSON_LIST.map((l, i) => {
    const skill = skillOfLesson(l.id), unit = UNITS.indexOf(l.unit), reasons = [];
    let score = 200 - i * 2 - (unit < start ? 70 : 0);
    if (weak.has(skill)) { score += 300; reasons.push(`you have been missing ${skillById(skill).name.toLowerCase()} questions`); }
    if (p.goals.includes(skill)) { score += 90; reasons.push('it is one of your goals'); }
    const mine = p.interests.filter((g) => GENRE_LESSONS[g]?.includes(l.id));
    if (mine.length) { score += 45; reasons.push(`useful for ${mine.join(' and ')}`); }
    if (!reasons.length) reasons.push(unit < start ? 'a foundation you can return to' : `next in ${l.unit.title}`);
    return { id: l.id, title: l.title, unit: l.unit.title, skill, score, why: reasons.join(', '), revise: !!state.done?.[l.id] && weak.has(skill), done: !!state.done?.[l.id], solid: solid.has(skill) };
  }).filter((x) => x.revise || (!x.done && !x.solid)).sort((a, b) => b.score - a.score);
}

/* ----------------------------------------------------------- equipment */
export function kit(state) {
  const p = profile(state), phoneOnly = !p.cameras.some((c) => c.brand !== 'Phone');
  const focals = p.lenses.flatMap((l) => [l.min, l.max || l.min]).filter(Boolean);
  return {
    phoneOnly, manual: !phoneOnly, flash: p.extras.includes('flash'), tripod: p.extras.includes('tripod'), reflector: p.extras.includes('reflector'),
    wide: phoneOnly || focals.some((f) => f <= 28), tele: focals.some((f) => f >= 100), macro: p.lenses.some((l) => l.macro),
    widest: p.lenses.length ? Math.min(...p.lenses.map((l) => l.f || 5.6)) : phoneOnly ? 1.8 : 5.6, longest: focals.length ? Math.max(...focals) : phoneOnly ? 50 : 55,
    camera: p.cameras[0] ? `${p.cameras[0].brand} ${p.cameras[0].model || ''}`.trim() : 'your phone',
  };
}
export const fits = (item, k) => (item.needs || []).every((n) => k[n]);
const hash = (s) => [...s].reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) >>> 0, 7);
/** Items usable with this kit, scored by interest and weakness; ties vary by day and person. */
export function rank(state, items, seed = '') {
  const p = profile(state), k = kit(state), weak = new Set(weaknesses(state).map((w) => w.id)), who = JSON.stringify([p.experience, p.interests, p.cameras, p.learning]);
  const level = EXPERIENCE.indexOf(p.experience);
  return items.filter((i) => fits(i, k) && (i.level ?? 0) <= level + 1).map((i) => {
    const reasons = [];
    let score = (hash(seed + who + i.id) % 1000) / 100;
    if (i.genre && p.interests.includes(i.genre)) { score += 30; reasons.push(`you chose ${i.genre}`); }
    if (weak.has(i.skill)) { score += 40; reasons.push(`it practises ${skillById(i.skill).name.toLowerCase()}, which needs work`); }
    if (p.goals.includes(i.skill)) { score += 20; reasons.push('it matches a goal'); }
    if (state.challenges?.[i.id]) score -= 60;
    if (i.needs?.length) reasons.push(`uses your ${i.needs.join(' and ')}`);
    return { ...i, score, why: reasons.join('; ') || (p.interests.length ? 'something outside your usual genres' : 'a good all-round exercise') };
  }).sort((a, b) => b.score - a.score);
}
export const todaysChallenge = (state, bank, day) => rank(state, bank, day)[0];

/** Three questions' worth of focus: the weakest skills, then stale ones, then the next on the path. */
export function quizPlan(state, now = Date.now()) {
  const ids = [...weaknesses(state), ...stale(state, now)].map((c) => c.id);
  for (const x of allSkills(state)) if (x.done && x.level !== 'mastered') ids.push(x.id);
  return [...new Set(ids)].slice(0, 4);
}
export function quiz(state, size = 8, random = Math.random) {
  let skills = quizPlan(state);
  if (!skills.length) skills = pathway(state).slice(0, 2).map((x) => x.skill);
  const pool = LESSON_LIST.filter((l) => skills.includes(skillOfLesson(l.id))).flatMap((l) => l.ex.map((e, n) => ({ ...e, qid: `${l.id}#${n}` }))).filter((e) => e.t !== 'info' && e.t !== 'sim');
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  return { skills, questions: pool.slice(0, size) };
}

/* ------------------------------------------------------ the next steps */
/** What to put in front of this learner now, each with an understandable reason. */
export function recommend(state) {
  const p = profile(state), path = pathway(state), weak = weaknesses(state), out = [];
  if (path[0]) out.push({ kind: path[0].revise ? 'Revise' : 'Lesson', title: path[0].title, href: `lesson/${path[0].id}`, why: path[0].why });
  const skill = skillById(weak[0]?.id || p.goals[0] || path[0]?.skill || 'composition');
  const tool = { kind: 'Experiment', title: `Practise ${skill.name.toLowerCase()}`, href: skill.tools[0], why: weak.length ? 'your weakest area right now' : 'goes with what you are learning' };
  const mission = { kind: 'Mission', title: 'Today’s shooting challenge', href: 'create/daily', why: 'fitted to your equipment and interests' };
  const quizCard = { kind: 'Quiz', title: 'A quiz made from your answers', href: 'quiz', why: weak.length ? `focuses on ${weak.map((w) => w.name.toLowerCase()).slice(0, 2).join(' and ')}` : 'keeps earlier ideas fresh' };
  const read = { kind: 'Read', title: 'Field guides and glossary', href: 'library', why: 'you like things explained' };
  const order = { visual: [tool, mission, quizCard], practical: [mission, tool, quizCard], theory: [read, quizCard, tool], interactive: [quizCard, tool, mission] }[p.learning];
  out.push(...order);
  const unexplored = INTERESTS.filter((g) => !p.interests.includes(g));
  if (p.interests.length && unexplored.length) { const g = unexplored[hash(JSON.stringify(p.interests)) % unexplored.length]; out.push({ kind: 'Stretch', title: `Try ${g} photography`, href: 'create/missions', why: 'a genre you have not picked' }); }
  return out;
}
export function milestones(state) {
  const p = profile(state), out = weaknesses(state).slice(0, 2).map((w) => `Get 7 of your last 10 ${w.name.toLowerCase()} answers right`);
  for (const g of p.goals) if (competency(state, g).level !== 'mastered') out.push(`Master ${skillById(g).name.toLowerCase()}`);
  if (Object.keys(state.challenges || {}).length < 3) out.push('Complete 3 shooting challenges');
  if ((state.shots?.length || 0) < 5) out.push('Analyse 5 of your photographs');
  return out.slice(0, 4);
}

/* ------------------------------------------------- explanations by level */
export const EXPLAIN = { // beginner, intermediate, advanced
  camera: ['Hold the camera close, tuck your elbows in and press the button gently.', 'Keep the shutter faster than 1 over the focal length when handholding, unless stabilisation helps you.', 'Treat stabilisation as help with your shake only: it never stops the subject moving.'],
  focus: ['Put focus on the thing you care about most, usually the nearest eye.', 'Use single focus for still subjects and continuous focus with tracking for moving ones.', 'Manage focus area, tracking sensitivity and back-button focus to suit how the subject moves and what might cross in front.'],
  depth: ['A small f-number blurs the background. A large one keeps more of the scene sharp.', 'Blur also grows with a longer lens, a closer subject and a more distant background.', 'Choose aperture against the whole trade: depth of field, lens sharpness, diffraction and the light you have.'],
  motion: ['A fast shutter freezes movement; a slow one smears it.', 'Match speed to the subject: about 1/500 for running, 1/1000 and up for fast sport, longer for water.', 'Motion across the frame needs more speed than motion towards you; panning trades a sharp background for a sharp subject.'],
  exposure: ['Exposure is how light or dark the photo is. Aperture, shutter and ISO set it.', 'Meter, then check the histogram. Protect highlights and raise ISO only after choosing shutter and aperture.', 'Expose for the highlights you must keep, and weigh raised ISO against blur or missing depth.'],
  composition: ['Decide what the photo is of, then remove what is not helping.', 'Use position and layers: lines to lead the eye, space in front of movement, clean edges.', 'Control visual weight and relationships between elements; break guides only for a reason you can name.'],
  light: ['Look where the light comes from and whether its shadows are hard or soft.', 'Bigger, closer sources are softer. Move the subject or yourself to change the direction.', 'Shape ratios deliberately: key, fill, negative fill and separation, with falloff controlled by distance.'],
  colour: ['White balance stops pictures looking too orange or too blue.', 'Colours opposite on the wheel contrast; neighbours feel calm. Set white balance for mood, not just accuracy.', 'Control palette at capture, then grade shadows and highlights with restraint and consistent skin.'],
  lenses: ['A wide lens fits more in; a long lens brings things closer.', 'Perspective comes from where you stand; the lens decides how much of that view you keep.', 'Pick a lens for working distance, perspective, aperture and faults you can accept or correct.'],
  genres: ['Each kind of photography has a few habits that make it easier.', 'Plan around the subject: its speed, distance, light and your permission.', 'Develop a repeatable approach per genre, then decide which conventions you want to challenge.'],
  editing: ['Start by fixing brightness and colour, then crop.', 'Work non-destructively in order: white balance, exposure, contrast, colour, local changes, sharpening.', 'Edit to a stated intent across a set, with masks and curves, and keep an original you never overwrite.'],
  story: ['Ask what you want someone to feel or understand, and be kind to the people you photograph.', 'Build sets with a wide shot, people, details and a closing frame; get consent where it matters.', 'Edit for sequence and tension, caption truthfully and weigh the harm a picture could do.'],
};
export const explain = (skill, experience) => EXPLAIN[skill][Math.min(2, EXPERIENCE.indexOf(experience))];

/* ---------------------------------------------------- camera settings */
export const SCENES = [ // light level is EV at ISO 100; shutter in seconds
  { id: 'football', name: 'Football at night under floodlights', ev: 9, s: 1 / 1000, f: 2.8, focus: 'Continuous, tracking one player', tip: 'Get low on the sideline and wait for the action to come to your end.' },
  { id: 'indoor', name: 'Indoor sport', ev: 8, s: 1 / 800, f: 2.8, focus: 'Continuous with tracking', tip: 'Flicker from hall lights can band: use anti-flicker if your camera has it.' },
  { id: 'birds', name: 'Birds in flight', ev: 14, s: 1 / 2000, f: 5.6, focus: 'Continuous, wide or tracking area', tip: 'Start tracking before the bird reaches the spot you want.' },
  { id: 'portrait', name: 'Portrait outdoors in open shade', ev: 12, s: 1 / 320, f: 2.8, focus: 'Eye detection or single point on the near eye', tip: 'Turn the face towards the open sky for catchlights.' },
  { id: 'car', name: 'Moving car, panning', ev: 13, s: 1 / 60, f: 8, focus: 'Continuous', tip: 'Swing from the hips and keep following after you press.' },
  { id: 'moon', name: 'The moon', ev: 14, s: 1 / 250, f: 8, focus: 'Manual, magnified', tip: 'The moon is sunlit rock: expose for it, not for the black sky.' },
  { id: 'waterfall', name: 'Silky waterfall', ev: 11, s: 0.5, f: 11, focus: 'Single, then lock', tip: 'You need a tripod or a solid rock, and in bright light a neutral density filter.', steady: true },
  { id: 'concert', name: 'Concert', ev: 8, s: 1 / 320, f: 2.8, focus: 'Single point, continuous', tip: 'Check the venue allows cameras. Meter off faces, not stage lamps.' },
  { id: 'city', name: 'City at night', ev: 5, s: 4, f: 8, focus: 'Single, then manual', tip: 'Use the self-timer so your press does not shake the camera.', steady: true },
  { id: 'stars', name: 'Stars', ev: -6, s: 15, f: 2.8, focus: 'Manual on a bright star', tip: 'Go far from city lights on a moonless night.', steady: true },
];
const SHUTTER_NAMES = (s) => (s >= 0.4 ? `${s} s` : `1/${Math.round(1 / s)} s`);
export function settingsFor(sceneId, state) {
  const sc = SCENES.find((x) => x.id === sceneId), k = kit(state), notes = [];
  let f = sc.f, s = sc.s;
  if (k.widest > f) { f = k.widest; notes.push(`Your widest aperture is f/${k.widest}, so the camera has less light to work with than ideal.`); }
  let iso = 100 * 2 ** (Math.log2(f * f / s) - sc.ev);
  if (iso < 100) { iso = 100; if (sc.steady) notes.push('There is more light than this shutter speed needs at ISO 100: close the aperture further or add a neutral density filter.'); else { s = f * f / 2 ** sc.ev; notes.push('Plenty of light: a faster shutter than usual keeps ISO at 100.'); } }
  iso = Math.min(51200, Math.round(iso / 100) * 100);
  if (iso >= 6400) notes.push('Expect visible noise. Shoot raw, and accept noise before blur.');
  if (sc.steady && !k.tripod) notes.push('You have not listed a tripod: brace the camera on something solid.');
  if (['birds', 'moon', 'football'].includes(sc.id) && !k.tele) notes.push(`Your longest listed focal length is about ${k.longest} mm, so the subject will be small. Get closer or compose wide.`);
  if (k.phoneOnly) notes.push('On a phone, use its night, sport or portrait mode, or a manual app if you have one. Treat these numbers as the idea, not exact dials.');
  return { scene: sc, aperture: `f/${f}`, shutter: SHUTTER_NAMES(s >= 0.4 ? +s.toFixed(1) : s), iso, focus: sc.focus, tip: sc.tip, notes, why: `The shutter is set first by movement, then aperture, and ISO ${iso} makes up the light (about EV ${sc.ev}). These are starting points: check the result and adjust.` };
}

/* ------------------------------------------------------------- the coach */
const WORDS = { camera: ['hold', 'shake', 'steady', 'battery'], focus: ['focus', 'sharp', 'autofocus', 'blurry'], depth: ['aperture', 'f-stop', 'bokeh', 'depth', 'background blur'], motion: ['shutter', 'motion', 'freeze', 'pan', 'moving'], exposure: ['exposure', 'iso', 'dark', 'bright', 'noise', 'histogram', 'meter'], composition: ['compose', 'composition', 'thirds', 'frame', 'framing', 'leading', 'crop'], light: ['light', 'flash', 'shadow', 'softbox', 'reflector'], colour: ['colour', 'color', 'white balance', 'orange', 'blue cast'], lenses: ['lens', 'focal', 'zoom', 'prime', 'sensor', 'filter'], genres: ['portrait', 'street', 'landscape', 'macro', 'food', 'sport', 'wildlife'], editing: ['edit', 'lightroom', 'photoshop', 'raw', 'curve'], story: ['story', 'consent', 'ethics', 'portfolio', 'project', 'series'] };
/** A rule-based answer: matches words in the question to a skill and answers for this learner. */
export function coach(state, question) {
  const q = question.toLowerCase(), p = profile(state), k = kit(state);
  const hits = Object.entries(WORDS).map(([id, words]) => [id, words.filter((w) => q.includes(w)).length]).filter((x) => x[1]).sort((a, b) => b[1] - a[1]);
  const scene = SCENES.find((s) => q.includes(s.id) || s.name.toLowerCase().split(' ').some((w) => w.length > 4 && q.includes(w)));
  if (!hits.length && !scene) return { understood: false, text: 'I only know the topics in this course. Try words like aperture, focus, light, composition or a scene such as birds or concert.' };
  const skill = hits[0]?.[0] || 'genres', c = competency(state, skill);
  return {
    understood: true, skill, name: skillById(skill).name, text: explain(skill, p.experience), settings: scene ? settingsFor(scene.id, state) : null,
    gear: k.phoneOnly ? 'With a phone: tap to focus, move your feet and use the light you can see.' : `On ${k.camera}: your widest listed aperture is f/${k.widest} and longest focal length about ${k.longest} mm.`,
    memory: c.weak ? 'You have been missing questions on this lately, so it is near the top of your path.' : c.level === 'mastered' ? 'Your answers show you know this well.' : (state.asked || []).filter((a) => a === skill).length ? 'You have asked about this before.' : '',
    exercise: skillById(skill).tools[0], lesson: pathway(state).find((x) => x.skill === skill)?.id || skillById(skill).lessons[0],
  };
}
export const resetRecommendations = (state) => { delete state.stats; delete state.asked; delete state.challenges; state.review = {}; };
