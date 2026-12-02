// The curriculum: twelve modules that gather the lessons, tools, practical work and assessment that already exist.
// Nothing here duplicates a tool. A module only points at it, so one tool can serve several modules.
// Progress is never stored as a percentage: it is always worked out from what the learner actually did.
import { UNITS, LESSON_LIST, ASSIGNMENTS } from './content.js';

/** Each topic names the lesson that teaches it and a pattern that must appear in that lesson (checked by the tests). */
export const MODULES = [
  { n: 1, id: 'm1', title: 'Foundations of photography', colour: '#2f6fed',
    outcome: 'Name the parts of a camera, hold it steadily, choose a sensible lens and keep your kit ready.',
    topics: [['Camera anatomy', 'u1l1', /sensor/i], ['Camera types', 'u1l1', /mirrorless/i], ['Holding and operating a camera', 'u1l2', /steady|shake/i], ['Focus point and files', 'u1l3', /RAW/], ['Preparation and care', 'u1l4', /battery|card/i], ['Focal length', 'u5l1', /focal length/i], ['Sensors and crop factor', 'u5l3', /crop|sensor/i]],
    lessons: ['u1l1', 'u1l2', 'u1l3', 'u1l4', 'u5l1', 'u5l3'],
    experiment: ['explore/focal', 'explore/shake', 'explore/breathing'], practise: ['explore/lensid', 'explore/spot'], reference: ['know/words', 'know/cameras', 'know/gear', 'create/maintenance'],
    practical: { units: ['u1', 'u5'] }, reflect: 'What did you find hardest about holding the camera still, and what did you change?' },
  { n: 2, id: 'm2', title: 'The exposure triangle', colour: '#c9953f',
    outcome: 'Balance aperture, shutter speed and ISO, read a histogram and recover a badly exposed shot.',
    topics: [['Aperture', 'u2l1', /aperture/i], ['Shutter speed', 'u2l2', /shutter/i], ['ISO and balancing the triangle', 'u2l3', /ISO/], ['Metering and exposure modes', 'u2l4', /meter/i], ['Exposure compensation', 'u2l4', /compensation/i], ['Histograms', 'u2l5', /histogram/i]],
    lessons: ['u2l1', 'u2l2', 'u2l3', 'u2l4', 'u2l5'],
    experiment: ['explore/camera', 'explore/shutter', 'explore/bokeh', 'explore/range'], practise: ['explore/rescue', 'explore/histogram', 'explore/spot'], reference: ['know/formulas', 'know/mistakes'],
    practical: { units: ['u2'] }, reflect: 'Which of the three controls do you reach for first, and why?' },
  { n: 3, id: 'm3', title: 'Focus and depth of field', colour: '#5f9e7a',
    outcome: 'Choose how the camera focuses, control how much of the picture is sharp and separate a subject from its background.',
    topics: [['Focus points and modes', 'u1l3', /autofocus|focus mode|AF/i], ['Autofocus areas and tracking', 'm3a', /tracking/i], ['Depth of field', 'u5l2', /depth of field/i], ['Hyperfocal distance', 'm3b', /hyperfocal/i], ['Bokeh and separation', 'm3b', /bokeh/i], ['Focus stacking', 'm3b', /stacking/i]],
    lessons: ['u1l3', 'm3a', 'u5l2', 'm3b'],
    experiment: ['explore/bokeh', 'explore/stacking', 'explore/diffraction'], practise: ['explore/match', 'explore/spot'], reference: ['know/formulas'],
    practical: { assignment: 'm3' }, reflect: 'When did you want a blurred background and when did you want everything sharp?' },
  { n: 4, id: 'm4', title: 'Light and lighting', colour: '#8b90d6',
    outcome: 'Read the direction and quality of light, plan around the sun and shape light with a reflector or flash.',
    topics: [['Quality of light', 'u4l1', /soft|hard/i], ['Golden hour and blue hour', 'm4a', /golden hour/i], ['Shadows and direction', 'u4l4', /shadow|reflector|window/i], ['Flash', 'u7l1', /flash/i], ['Studio lighting', 'u7l1', /studio|key|fill/i]],
    lessons: ['u4l1', 'm4a', 'u4l4', 'u7l1'],
    experiment: ['explore/lighting', 'explore/golden', 'explore/flash', 'explore/reflector'], practise: ['explore/lightspot'], reference: ['know/lightterms', 'know/patterns', 'know/weather'],
    practical: { units: ['u4'] }, reflect: 'Where was the light coming from in your best picture, and did you choose that?' },
  { n: 5, id: 'm5', title: 'Composition and visual design', colour: '#c06c9d',
    outcome: 'Place a subject deliberately, use lines, frames, space and pattern, and control where the eye goes first.',
    topics: [['Rule of thirds and placement', 'u3l1', /thirds/i], ['Lines, frames and space', 'u3l2', /leading line|frame|space/i], ['Balance, depth and viewpoint', 'u3l3', /balance|depth|viewpoint/i], ['Edges and backgrounds', 'u3l4', /edge|background/i], ['Patterns, minimalism and hierarchy', 'm5a', /hierarchy/i]],
    lessons: ['u3l1', 'u3l2', 'u3l3', 'u3l4', 'm5a'],
    experiment: ['edit/overlay', 'edit/xray', 'explore/edges', 'explore/anatomy'], practise: ['explore/distraction', 'explore/memory'], reference: ['know/composing'],
    practical: { units: ['u3'] }, reflect: 'Which composition idea changed how you look at a scene?' },
  { n: 6, id: 'm6', title: 'Movement and action', colour: '#e0743a',
    outcome: 'Freeze motion, blur it on purpose, pan, track a subject and plan long exposures and time-lapses.',
    topics: [['Freezing and blurring motion', 'u6l2', /sport|motion|shutter/i], ['Panning, tracking and burst', 'm6a', /pan/i], ['Long exposures and ND filters', 'm6b', /neutral density/i], ['Time-lapse', 'm6b', /time-lapse/i]],
    lessons: ['u6l2', 'm6a', 'm6b'],
    experiment: ['explore/shutter', 'explore/tracking', 'explore/longexposure', 'explore/lapse', 'explore/nd'], practise: ['explore/moment', 'explore/venue'], reference: ['know/formulas'],
    practical: { assignment: 'm6' }, reflect: 'What happened to your keeper rate when you changed shutter speed?' },
  { n: 7, id: 'm7', title: 'Photography genres', colour: '#4f93c4',
    outcome: 'Choose settings, approach and ethics for portraits, landscapes, wildlife, architecture, products, events and the night sky.',
    topics: [['Portraits and events', 'u6l1', /portrait/i], ['Street and sport', 'u6l2', /street/i], ['Landscape and macro', 'u6l3', /landscape/i], ['Food and places', 'u6l4', /food/i], ['Wildlife', 'm7a', /wildlife|bird/i], ['Architecture and interiors', 'm7b', /vertical/i], ['Product and still life', 'm7c', /product/i], ['Documentary and events', 'm7d', /caption/i], ['Astrophotography', 'm7e', /500 rule|Milky Way/i]],
    lessons: ['u6l1', 'u6l2', 'u6l3', 'u6l4', 'm7a', 'm7b', 'm7c', 'm7d', 'm7e'],
    experiment: ['explore/astro', 'explore/venue', 'explore/decisions'], practise: ['explore/decisions', 'explore/lensid'], reference: ['know/playbooks', 'know/genres'],
    practical: { units: ['u6'] }, reflect: 'Which genre did you expect to enjoy least, and did that change?' },
  { n: 8, id: 'm8', title: 'Colour science and white balance', colour: '#c06c9d',
    outcome: 'Control white balance, understand colour spaces and use colour deliberately.',
    topics: [['White balance', 'u4l2', /white balance/i], ['Colour relationships', 'u4l3', /colour|complement/i], ['RGB and colour spaces', 'm8a', /sRGB/], ['Saturation, vibrance and grading', 'm8a', /vibrance/i]],
    lessons: ['u4l2', 'u4l3', 'm8a'],
    experiment: ['explore/white', 'explore/harmony', 'explore/underwater', 'edit/isolate'], practise: ['explore/rescue'], reference: ['know/colourspace'],
    practical: { task: { title: 'One scene, three colour moods', brief: 'Photograph one scene and make three versions: neutral, warm and cool. Keep exposure the same.', steps: ['Set a fixed white balance for the neutral version', 'Change only the white balance for warm and cool', 'Check skin tones or neutral objects in all three'], self: ['The three differ only in colour', 'I can say which mood suits the scene', 'I used a neutral object to judge the colour'] } }, reflect: 'Which colour mood suited the scene best, and why?' },
  { n: 9, id: 'm9', title: 'Digital editing and post-processing', colour: '#5f9e7a',
    outcome: 'Edit in a sensible order, shape tone with curves, work selectively and keep the original safe.',
    topics: [['RAW against JPEG and workflow', 'u7l2', /RAW|workflow/i], ['Tone and curves', 'm9a', /curve/i], ['Colour correction', 'm9a', /white balance/i], ['Non-destructive editing', 'm9a', /non-destructive/i], ['Selective editing', 'm9b', /mask/i], ['Sharpening and noise', 'm9b', /sharpen/i]],
    lessons: ['u7l2', 'm9a', 'm9b'],
    experiment: ['edit/curves', 'edit/burn', 'edit/detail', 'edit/raw', 'edit/bw'], practise: ['explore/rescue'], reference: ['know/export', 'know/batch', 'edit/academy', 'edit/recipes'],
    practical: { task: { title: 'Edit one picture three ways', brief: 'Take one RAW or JPEG you like. Edit it three ways and keep the original untouched.', steps: ['Copy the original and keep it unchanged', 'Edit in order: crop, exposure, contrast, colour, sharpen', 'Use Before and after to compare your versions'], self: ['My original is untouched', 'I edited in a sensible order', 'I can explain what each version changed'] } }, reflect: 'What did you change that you would not change again?' },
  { n: 10, id: 'm10', title: 'Advanced photography science', colour: '#2f6fed',
    outcome: 'Explain diffraction and lens faults, dynamic range, noise and HDR, and when to use ND filters, polarisers and computational tools.',
    topics: [['Supports and filters', 'u5l4', /filter/i], ['Optics, diffraction and aberrations', 'm10a', /diffraction/i], ['Dynamic range, noise and HDR', 'm10b', /dynamic range/i], ['ND filters and polarisers', 'm10c', /polariser/i], ['Computational photography', 'm10c', /computational/i]],
    lessons: ['u5l4', 'm10a', 'm10b', 'm10c'],
    experiment: ['explore/faults', 'explore/diffraction', 'explore/range', 'explore/nd', 'explore/rolling', 'explore/stacking'], practise: ['explore/match'], reference: ['know/formulas', 'know/myths'],
    practical: { task: { title: 'Find your lens’s sharpest aperture', brief: 'Shoot the same detailed, still scene at four or five apertures from wide open to the smallest, on a tripod.', steps: ['Keep focus, ISO and position fixed', 'Change only the aperture, adjusting shutter speed', 'Compare the corners and centre at 100 percent'], self: ['Only the aperture changed', 'I compared at 100 percent', 'I can name my lens’s best aperture'] } }, reflect: 'What surprised you about your own lens?' },
  { n: 11, id: 'm11', title: 'Artistic development and storytelling', colour: '#c9953f',
    outcome: 'Find the pattern in your own work, edit a set into a story and give and take useful critique.',
    topics: [['Story and sequencing', 'u7l4', /story|sequenc|project/i], ['Vision and style', 'm11a', /style/i], ['Critique', 'm11a', /critique/i], ['Photo essays and editing a set', 'm11b', /essay/i]],
    lessons: ['u7l4', 'm11a', 'm11b'],
    experiment: ['explore/creative', 'create/storyboard', 'create/moodboard'], practise: ['explore/contact', 'explore/burst'], reference: ['know/movements', 'know/artistic', 'create/portfolio'],
    practical: { units: ['u7'] }, reflect: 'What do your strongest pictures have in common?' },
  { n: 12, id: 'm12', title: 'Professional photography', colour: '#e0743a',
    outcome: 'Price a job, protect your rights and your client’s, and run a job from brief to delivery.',
    topics: [['Ethics, consent and portfolio', 'u7l3', /consent|ethic|portfolio/i], ['Pricing and quoting', 'm12a', /quote/i], ['Copyright, licensing and releases', 'm12b', /licen[cs]e/i], ['Clients, contracts and workflow', 'm12c', /contract/i]],
    lessons: ['u7l3', 'm12a', 'm12b', 'm12c'],
    experiment: ['work/pricing', 'work/print', 'work/budget'], practise: ['explore/decisions'], reference: ['work/legal', 'work/documents', 'work/careers', 'work/templates', 'work/business'],
    practical: { task: { title: 'Quote, agree and deliver a pretend job', brief: 'Take a real or imagined small job. Write the quote, the terms and the delivery checklist.', steps: ['Work out your costs and time with the quote calculator', 'Write the terms using the brief template', 'List what you will deliver and when'], self: ['My price counts preparation and editing as well as shooting time', 'My terms say what is included and what costs extra', 'I know where the pictures will be backed up'] } }, reflect: 'What would you do differently the first time a real client asked for a price?' },
];

/** Practical work set up for modules that have no earlier assignment. Photo checks are the ones the assignment page already runs. */
export const MODULE_ASSIGNMENTS = {
  m3: { title: 'Sharp subject, soft background', brief: 'Photograph one subject close to the camera with the background well behind it and the aperture wide open.', slots: [{ label: 'Your photo', checks: [{ k: 'sharp', req: true }, { k: 'exposure', req: false }] }], self: ['The subject is the sharpest part', 'The background is clearly softer', 'I chose the focus point myself'] },
  m6: { title: 'A panned moving subject', brief: 'Follow a moving subject with the camera at a slow shutter speed such as 1/30 to 1/60 s. Try many times and keep the best.', slots: [{ label: 'Your pan', checks: [{ k: 'slow', req: false }, { k: 'exposure', req: false }] }], self: ['The subject is fairly sharp and the background streaks', 'I followed the subject before and after the click', 'I tried at least ten times'] },
};

/** Every photo assignment: the seven chapter ones and the module ones. */
export const ASSIGN = { ...ASSIGNMENTS, ...MODULE_ASSIGNMENTS };
export const assignmentTitle = (id) => ASSIGN[id]?.title || id;

export const PATHS = {
  complete: { name: 'Complete course', blurb: 'All twelve modules in order, from fundamentals to the professional.', order: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] },
  practical: { name: 'Practical photographer', blurb: 'More shooting sooner. The science modules come after the craft ones.', order: [1, 2, 3, 4, 5, 6, 7, 9, 11, 12, 8, 10] },
  technical: { name: 'Photography scientist', blurb: 'Optics, light and colour earlier. The genres and the business come later.', order: [1, 2, 3, 10, 8, 4, 5, 6, 9, 7, 11, 12] },
};

export const PASS = 0.7, TEST_OUT = 0.85, TEST_SIZE = 10;
export const byId = (id) => MODULES.find((m) => m.id === id);
export const byN = (n) => MODULES.find((m) => m.n === +n);
const lessonById = (id) => LESSON_LIST.find((l) => l.id === id);

/** Where the learner's curriculum data lives. Old saves without it get a fresh record. */
export function cur(state) {
  if (!state.cur) state.cur = {};
  const c = state.cur;
  c.path ||= 'complete'; c.tests ||= {}; c.practical ||= {}; c.reflect ||= {}; c.tried ||= {}; c.goals ||= []; c.diag ||= null;
  return c;
}

export const moduleLessons = (m) => m.lessons.map(lessonById).filter(Boolean);
export const moduleOf = (lessonId) => MODULES.filter((m) => m.lessons.includes(lessonId));
export const assignmentIds = (m) => m.practical.units || (m.practical.assignment ? [m.practical.assignment] : []);
export const hasTask = (m) => !!m.practical.task;

/** The three kinds of progress, kept apart. A finished lesson is never counted as skill. */
export function progress(state, m, now = Date.now()) {
  const c = cur(state), ls = m.lessons, done = ls.filter((id) => state.done?.[id]).length;
  const test = c.tests[m.id], passed = !!test?.passed, testedOut = !!test?.testedOut;
  const ids = assignmentIds(m), photoDone = ids.filter((u) => state.work?.[u]?.passed).length;
  const practicalDone = hasTask(m) ? !!c.practical[m.id] : photoDone === ids.length;
  const reflected = !!c.reflect[m.id]?.text;
  const tried = [...m.experiment, ...m.practise].filter((h) => c.tried[h]).length;
  return {
    lessonsDone: done, lessons: ls.length, learned: done === ls.length || testedOut,
    tried, tools: m.experiment.length + m.practise.length,
    test: test ? { best: test.best, passed, testedOut, at: test.at } : null,
    practicalDone, photoDone, photoTotal: ids.length, reflected,
    knowledge: testedOut ? 1 : passed ? Math.max(test.best, PASS) : done / ls.length * 0.5,
    complete: (done === ls.length || testedOut) && passed && practicalDone,
  };
}

/** The six stages of a module, in order, each with whether it is done. */
export function stages(state, m) {
  const p = progress(state, m);
  return [
    { id: 'learn', name: 'Learn', done: p.learned, detail: `${p.lessonsDone} of ${p.lessons} lessons` },
    { id: 'experiment', name: 'Experiment', done: p.tried > 0, detail: p.tried ? `${p.tried} of ${p.tools} tools tried` : 'Open a simulator' },
    { id: 'create', name: 'Create', done: p.practicalDone, detail: hasTask(m) ? (p.practicalDone ? 'Task done, self-assessed' : 'A task to do') : `${p.photoDone} of ${p.photoTotal} photo assignments` },
    { id: 'assess', name: 'Assess', done: !!p.test?.passed, detail: p.test ? (p.test.testedOut ? 'Tested out' : `Best ${Math.round(p.test.best * 100)}%`) : 'Take the module test' },
    { id: 'reflect', name: 'Reflect', done: p.reflected, detail: p.reflected ? 'Written' : 'Write a few lines' },
  ];
}

/** The module test: mixed from the lessons of the module, questions that need no picture. */
export const TEST_TYPES = ['mc', 'tf', 'match', 'order'];
export function testPool(m) {
  return moduleLessons(m).flatMap((l) => l.ex.map((e, n) => ({ ...e, qid: `${l.id}#${n}` }))).filter((e) => TEST_TYPES.includes(e.t));
}
export function recordTest(state, m, firstTry, total, { testOut = false, now = Date.now() } = {}) {
  const c = cur(state), score = total ? firstTry / total : 0, old = c.tests[m.id] || {};
  const passed = old.passed || score >= PASS, out = old.testedOut || (testOut && score >= TEST_OUT);
  c.tests[m.id] = { best: Math.max(old.best || 0, score), passed: passed || out, testedOut: out, at: now, tries: (old.tries || 0) + 1 };
  return c.tests[m.id];
}

export const pathOrder = (state) => PATHS[cur(state).path].order.map(byN);
/** Experience from the setup questions, and the placement check, choose where the route begins. Earlier modules come round afterwards. */
export const START_MODULE = { new: 1, some: 3, confident: 5 };
export function startOrder(state) {
  const order = pathOrder(state), c = cur(state), from = c.diag?.start ?? START_MODULE[state.prefs?.level] ?? 1;
  const at = Math.max(0, order.findIndex((m) => m.n === from));
  return [...order.slice(at), ...order.slice(0, at)];
}

/** What to do now: the first unfinished thing in the first unfinished module on the learner's path. */
export function next(state) {
  for (const m of startOrder(state)) {
    const p = progress(state, m);
    const lesson = m.lessons.find((id) => !state.done?.[id] && !p.test?.testedOut);
    if (lesson) return { m, kind: 'lesson', href: `lesson/${lesson}`, label: `Lesson: ${lessonById(lesson)?.title}`, why: `Next in ${m.title}.` };
    if (!p.tried) return { m, kind: 'experiment', href: m.experiment[0], label: 'Try it in a simulator', why: 'See the idea move before you take the test.' };
    if (!p.practicalDone) return { m, kind: 'create', href: practicalHref(m, state), label: practicalLabel(m), why: 'Apply it to real photography.' };
    if (!p.test?.passed) return { m, kind: 'assess', href: `module/${m.n}/test`, label: 'Module test', why: 'Show you understand it.' };
    if (!p.reflected) return { m, kind: 'reflect', href: `module/${m.n}/reflect`, label: 'Reflect on the module', why: 'A few lines on what you learnt.' };
  }
  return null;
}
export const practicalHref = (m, state) => hasTask(m) ? `module/${m.n}/task` : `assign/${assignmentIds(m).find((u) => !state?.work?.[u]?.passed) || assignmentIds(m)[0]}`;
export const practicalLabel = (m) => hasTask(m) ? m.practical.task.title : `Photo assignment`;

/** After a lesson: the next step that follows it inside that lesson's module, then the rest of the path. */
export function afterLesson(state, lessonId) {
  const ms = moduleOf(lessonId);
  const m = ms.find((x) => x.lessons.includes(lessonId) && !progress(state, x).complete) || ms[0];
  if (!m) return next(state);
  const rest = m.lessons.find((id) => !state.done?.[id]);
  if (rest) return { m, kind: 'lesson', href: `lesson/${rest}`, label: `Lesson: ${lessonById(rest)?.title}`, why: `Next in ${m.title}.` };
  return next(state) && next(state).m === m ? next(state) : { m, kind: 'module', href: `module/${m.n}`, label: `${m.title} overview`, why: 'This module’s lessons are done.' };
}

/** The curriculum connections of a tool: modules that list it, or that teach a lesson the tool already names. */
export function connections(href, lessonIds = []) {
  return MODULES.filter((m) => [...m.experiment, ...m.practise, ...m.reference].includes(href) || lessonIds.some((id) => m.lessons.includes(id)))
    .map((m) => ({ m, lessons: moduleLessons(m).filter((l) => lessonIds.includes(l.id)) }));
}

/** First-use placement: one question per module, drawn from its own lessons. */
export function diagnostic(random = Math.random) {
  return MODULES.map((m) => {
    const pool = testPool(m).filter((e) => e.t === 'mc' || e.t === 'tf');
    return { m, q: pool[Math.floor(random() * pool.length)] };
  });
}
export function placement(answers) {
  const right = (n) => answers[n];
  const firstWeak = MODULES.find((m) => !right(m.n));
  return { start: firstWeak || MODULES[MODULES.length - 1], score: Object.values(answers).filter(Boolean).length };
}

/** Everything that exists but is not placed in any module. Used by the tests and the audit. */
export function unplaced(toolHrefs) {
  const placed = new Set(MODULES.flatMap((m) => [...m.experiment, ...m.practise, ...m.reference]));
  return toolHrefs.filter((h) => !placed.has(h));
}
export const unitCount = UNITS.length;
