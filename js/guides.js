// The weekly photo class, field playbooks, recipes to recreate, camera terms and places to learn elsewhere.
// All wording here is Shutterpath's own. Other sites are linked, never copied.
import { addXp } from './store.js';
import { profile } from './engine.js';
import { LESSON_LIST } from './content.js';
import { RESOURCES, CHECKED } from './resources.js';
import { $, esc } from './util.js';

/* ----------------------------------------------------------- the class */
// [title, lesson ids, tools, shooting assignment, three questions to ask your own pictures]
export const WEEKS = [
  ['See before you shoot', ['u3l4'], ['explore/edges'], 'Twenty frames of one ordinary place. No two from the same spot.', ['Which frame surprised you?', 'What crept in at the edges?', 'What is the subject of your best one?']],
  ['Aperture', ['u2l1'], ['explore/bokeh'], 'One subject at your widest aperture, a middle one and a narrow one.', ['How did the background change?', 'Is the part that matters sharp?', 'Which would you keep, and why?']],
  ['Shutter speed', ['u2l2'], ['explore/shutter', 'explore/camera'], 'One moving subject: freeze it, blur it, then pan with it.', ['What speed froze it?', 'Is the blur deliberate or accidental?', 'Did you keep the background still?']],
  ['ISO and exposure', ['u2l3', 'u2l4', 'u2l5'], ['explore/camera', 'explore/range'], 'The same dim scene at a low, middle and high ISO, correctly exposed.', ['Where does noise appear first?', 'Does the histogram touch either end?', 'What did you trade for the lower ISO?']],
  ['Focus', ['u1l3'], ['explore/spot'], 'Five portraits or objects, placing the focus point yourself each time.', ['Is the sharpest point where you meant?', 'Which focus mode did you use?', 'What made the misses miss?']],
  ['Light direction', ['u4l1', 'u4l4'], ['explore/lighting', 'explore/anatomy'], 'One subject lit from the front, the side and behind.', ['Which shows shape best?', 'Hard or soft shadow edges?', 'Where did you need light bounced back?']],
  ['Composition', ['u3l1', 'u3l2', 'u3l3'], ['edit/overlay'], 'Use a line, a frame and empty space: one picture each.', ['Where does your eye enter and leave?', 'Does the device help the subject?', 'What could you remove?']],
  ['Colour', ['u4l2', 'u4l3'], ['explore/white', 'explore/harmony'], 'A set of four pictures that share one colour scheme.', ['Which colours carry the set?', 'Is white balance a choice or an accident?', 'Does one picture not belong?']],
  ['Edit and select', ['u7l2', 'u7l4'], ['explore/burst', 'studio/edit'], 'Choose ten pictures from everything so far. Edit them to belong together.', ['What did you reject that you love?', 'Did editing rescue or improve?', 'What is your most repeated mistake?']],
  ['Final project', ['u7l3'], ['create/portfolio'], 'Eight to twelve pictures on one subject you care about, with a title and a short statement.', ['Could a stranger tell what it is about?', 'Which picture opens it, and which closes it?', 'What would you shoot differently next time?']],
];
export const weeksDone = (state) => WEEKS.filter((_, i) => state.course?.[i]?.done).length;
function course(box, { state, persist }) {
  const open = Math.min(WEEKS.length - 1, WEEKS.findIndex((_, i) => !state.course?.[i]?.done) >>> 0);
  box.innerHTML = `<p class="muted">Ten weeks at your own pace: learn a little, try it, shoot it, look hard at the result. <b class="count"></b></p>
    ${WEEKS.map(([title, lessons, tools, job, asks], i) => `<details class="note panel" data-week="${i}" ${i === open ? 'open' : ''}><summary><b>Week ${i + 1}: ${title}</b> <span class="tag">${state.course?.[i]?.done ? 'Done' : ''}</span></summary>
      <p class="row">${lessons.map((l, n) => `<a class="pill" href="#lesson/${l}"><span>Lesson${lessons.length > 1 ? ` ${n + 1}` : ''}</span></a>`).join('')}${tools.map((t) => `<a class="pill" href="#${t}"><span>Try: ${t.split('/')[1]}</span></a>`).join('')}</p>
      <p><b>Shoot:</b> ${job}</p><p><b>Then ask yourself:</b></p><ul>${asks.map((q) => `<li>${q}</li>`).join('')}</ul>
      <label class="field">What I noticed<textarea maxlength="800" rows="3">${esc(state.course?.[i]?.note || '')}</textarea></label>
      <label class="tick"><input type="checkbox" ${state.course?.[i]?.done ? 'checked' : ''}> I shot this and looked at the results</label></details>`).join('')}
    <section class="panel"><h2 class="label">Get another pair of eyes</h2><p>Show your week’s picture to someone you trust and ask: what did you look at first? You can also join the r/photoclass community, or write to <a href="#space/contact">Deva</a>.</p></section>`;
  const count = () => { $('.count', box).textContent = `${weeksDone(state)} of ${WEEKS.length} weeks done.`; };
  box.oninput = (e) => {
    const d = e.target.closest('[data-week]'); if (!d) return;
    const entry = ((state.course ||= {})[d.dataset.week] ||= {});
    if (e.target.type === 'checkbox') { if (e.target.checked && !entry.paid) { addXp(state, 5); entry.paid = true; } entry.done = e.target.checked; $('.tag', d).textContent = entry.done ? 'Done' : ''; count(); } else entry.note = e.target.value;
    persist();
  };
  count();
}

/* ------------------------------------------------------------ cards */
const cardsOf = (lead, list) => (box) => { box.innerHTML = `<p class="muted">${lead}</p><div class="hubgrid">${list.map(([title, facts, steps]) => `<article class="panel"><h3>${title}</h3>${facts.map(([k, v]) => `<p><b>${k}:</b> ${v}</p>`).join('')}<ol>${steps.map((s) => `<li>${s}</li>`).join('')}</ol></article>`).join('')}</div>`; };

export const PLAYBOOKS = [
  ['Harsh midday sun', [['Problem', 'Hard shadows, squinting, very wide brightness range'], ['Start', 'ISO 100, f/4 to f/8, fast shutter']], ['Move people into open shade, or turn their back to the sun', 'Expose for the face', 'Or use the shadows as the subject']],
  ['Backlit portrait', [['Problem', 'Meter darkens the face; flare'], ['Start', 'f/2 to f/2.8, +1 to +2 exposure compensation']], ['Meter on the face', 'Bounce light back with anything white', 'Shade the lens with your hand if flare is unwanted']],
  ['Night street and neon', [['Problem', 'Little light, mixed colours'], ['Start', 'f/1.8 to f/2.8, 1/200 s, ISO 1600 to 6400']], ['Expose for the signs so they keep colour', 'Stand people near shop windows', 'Shoot raw and set white balance later']],
  ['Fast indoor sport', [['Problem', 'Dim, flickering, colour cast'], ['Start', '1/1000 s, widest aperture, ISO 3200 or higher']], ['Turn on anti-flicker if your camera has it', 'Set a custom white balance from something white', 'Continuous autofocus and short bursts']],
  ['Rain and reflections', [['Problem', 'Wet gear, grey sky'], ['Start', '1/500 s to freeze drops, 1/30 s to streak them']], ['Protect the camera and wipe the front element often', 'Get low to the puddle', 'Look for dark backgrounds so rain shows against them']],
  ['Golden hour', [['Problem', 'Light changes by the minute'], ['Start', 'f/2.8 to f/8, ISO 100 to 400']], ['Arrive early with the plan made', 'Try the sun beside, then behind your subject', 'Keep shooting after sunset into blue hour']],
];
export const BLUEPRINTS = [
  ['Window portrait with a card fill', [['Need', 'A window out of direct sun, white card or foam board'], ['Look', 'Soft side light with open shadows']], ['Seat the person side-on, about a metre from the window', 'Turn the face slightly to the light', 'Hold the card on the shadow side and move it until you like the shadow', 'Focus on the near eye']],
  ['Dramatic triangle of light', [['Need', 'One window with curtains, or one lamp'], ['Look', 'Rembrandt: a small lit triangle on the far cheek']], ['Narrow the curtains to make a smaller source', 'Raise the light above eye level, about 45° to the side', 'Turn the face until the triangle appears', 'Expose for the lit cheek']],
  ['Rim light and dark background', [['Need', 'A desk lamp, a dark wall or doorway'], ['Look', 'A bright outline around hair or an object']], ['Place the lamp behind and to one side, out of frame', 'Keep the background far away', 'Expose for the outline and let the rest fall dark']],
  ['Hard-light still life', [['Need', 'A phone torch, a table, plain paper'], ['Look', 'Crisp, graphic shadows']], ['Darken the room', 'Hold the torch low to stretch shadows', 'Compose the shadow as carefully as the object']],
  ['Soft product shot', [['Need', 'A bright window, a thin white curtain, white paper'], ['Look', 'Clean, even light']], ['Curve the paper up behind the object', 'Light from one side through the curtain', 'Add a white card opposite']],
  ['Light trails', [['Need', 'Tripod, a safe place above a road'], ['Look', 'Streaks of traffic light']], ['ISO 100, f/8 to f/11', 'Start at 4 s and adjust', 'Use the self-timer and stay off the road']],
];

export const CAMERA_WORDS = [ // brand, aperture priority, shutter priority, one-shot focus, tracking focus
  ['Canon', 'Av', 'Tv', 'One-Shot AF', 'Servo AF'],
  ['Nikon', 'A', 'S', 'AF-S', 'AF-C'],
  ['Sony', 'A', 'S', 'AF-S', 'AF-C'],
  ['Fujifilm', 'A (shutter dial on A, set the aperture)', 'S (aperture on A, set the shutter)', 'AF-S', 'AF-C'],
  ['Panasonic', 'A', 'S', 'AFS', 'AFC'],
  ['OM System', 'A', 'S', 'S-AF', 'C-AF'],
  ['Pentax', 'Av', 'Tv', 'AF.S', 'AF.C'],
  ['Leica', 'A', 'S', 'AFs', 'AFc'],
];
function words(box, { state }) {
  const mine = new Set(profile(state).cameras.map((c) => c.brand));
  box.innerHTML = `<p class="muted">What the same idea is called on your camera. Names and controls vary by model and firmware, so check your manual. <a href="#you">Add your camera</a> to highlight its row.</p>
    <div class="scroll"><table class="ref"><tr><th>Brand</th><th>You choose the aperture</th><th>You choose the shutter</th><th>Focus once</th><th>Keep focusing</th></tr>${CAMERA_WORDS.map((r) => `<tr class="${mine.has(r[0]) ? 'on' : ''}">${r.map((c, i) => `<td>${i ? c : `<b>${c}</b>${mine.has(c) ? ' (yours)' : ''}`}</td>`).join('')}</tr>`).join('')}</table></div>
    <p class="muted">Many phones have no priority modes. Look for a Pro or manual mode, and tap and hold to lock focus and exposure.</p>`;
}

/* ---------------------------------------------------- learn elsewhere */
const find = (q) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
const web = (q) => `https://duckduckgo.com/?q=${encodeURIComponent(q)}`;
export const ELSEWHERE = [
  ['Stage 1: camera and exposure', [
    ['CameraSim', 'https://camerasim.com/', 'Practise motion and exposure on an animated scene.'],
    ['DOFSimulator', 'https://dofsimulator.net/en/', 'Preview background blur for exact sensor, lens and distance.'],
    ['Exposure triangle simulator (Andersen Images)', web('Andersen Images exposure triangle simulator'), 'A minimal cause-and-effect simulator. Link opens a search.'],
    ['r/photoclass', 'https://www.reddit.com/r/photoclass/', 'A free community course with shooting assignments and feedback.'],
    ['Harvard: Exposing Digital Photography', find('Exposing Digital Photography Armendariz'), 'Recorded university lectures. An older course; the optics still apply.'],
    ['Alison', 'https://alison.com/learn/photography', 'Self-paced modules. Free to study; certificates cost money.'],
    ['Simon d’Entremont', find('Simon d’Entremont photography'), 'Autofocus, metering, noise and back-button focus.'],
  ]],
  ['Stage 2: composition and seeing', [
    ['Jamie Windsor', find('Jamie Windsor photography'), 'Composition, colour and why pictures affect us.'],
    ['Eric Kim', 'https://erickimphotography.com/', 'Street photography and composition guides.'],
    ['FilmGrab', 'https://film-grab.com/', 'Film frames for studying light, colour and framing.'],
    ['ShotDeck', 'https://shotdeck.com/', 'A searchable film-still library. Check its current terms.'],
    ['B&H Event Space', 'https://www.bhphotovideo.com/explora/videos/event', 'Long talks and workshops by working photographers.'],
  ]],
  ['Stage 3: lighting', [
    ['Visual Education lighting visualiser', 'https://visualeducation.com/studio-lighting-visualiser/', 'Compare studio modifiers on one portrait. Free without registration.'],
    ['Strobist', 'https://strobist.com/', 'Off-camera flash from zero. Archived since 2021, courses still readable.'],
    ['Broncolor lighting setups', web('broncolor how to lighting setups'), 'Studio setup breakdowns. Link opens a search.'],
    ['Fstoppers', 'https://fstoppers.com/', 'Lighting, portrait and critique articles. Some courses are paid.'],
  ]],
  ['Stage 4: genres and how-tos', [
    ['Digital Photography School', 'https://digital-photography-school.com/', 'A large archive for almost any shooting situation.'],
    ['PetaPixel', 'https://petapixel.com/', 'News, techniques and tutorials.'],
    ['DPReview studio comparison', 'https://www.dpreview.com/reviews/studiocompare.asp', 'Compare noise and detail between cameras on one test scene.'],
  ]],
  ['Stage 5: the technical side', [
    ['Cambridge in Colour', 'https://cambridgeincolour.com/tutorials', 'Visual tutorials on histograms, range, diffraction and colour.'],
    ['Lensrentals blog', 'https://www.lensrentals.com/blog/', 'How lenses and autofocus really behave.'],
    ['Photons to Photos', 'https://www.photonstophotos.net/', 'Measured sensor charts by Bill Claff.'],
  ]],
  ['Stage 6: editing', [
    ['darktable', 'https://www.darktable.org/', 'Free, open-source raw editor.'],
    ['RawTherapee', 'https://www.rawtherapee.com/', 'Another free raw editor.'],
    ['GIMP', 'https://www.gimp.org/', 'Free, open-source image editor.'],
    ['Photopea', 'https://www.photopea.com/', 'A layered editor in the browser. Free with adverts.'],
    ['PIXLS.US', 'https://pixls.us/', 'Tutorials and forum for open-source photography.'],
    ['Boris Hajdukovic', find('Boris Hajdukovic darktable'), 'Watch raw files edited in darktable.'],
  ]],
];
export const PATH = [
  ['Weeks 1 and 2', 'Controls', 'The virtual camera here, plus Cambridge in Colour on exposure and histograms.'],
  ['Weeks 3 and 4', 'Practice', 'Shoot the weekly class (or r/photoclass) in manual or aperture priority.'],
  ['Month 2', 'Composition and light', 'Jamie Windsor, film frames on FilmGrab, then Strobist Lighting 101.'],
  ['Ongoing', 'Editing and genres', 'darktable or Photopea, and Digital Photography School when you try a new genre.'],
];
function elsewhere(box) {
  box.innerHTML = `<p class="muted">Good free places beyond Shutterpath. They belong to their authors, are not affiliated with this app, and can change or close. Canon’s “Outside of Auto” simulator is left out because users report it no longer opens.</p>
    <section class="panel"><h2 class="label">A suggested path</h2><ol>${PATH.map(([when, what, how]) => `<li><b>${when}, ${what.toLowerCase()}:</b> ${how}</li>`).join('')}</ol><a class="more" href="#create/class">Start the weekly class</a></section>
    ${ELSEWHERE.map(([stage, list]) => `<section class="block"><div class="blockhead"><h2>${stage}</h2></div><ul class="plain">${list.map(([n, url, why]) => `<li><a href="${url}" target="_blank" rel="noopener noreferrer"><b>${n}</b></a><small>${why}</small></li>`).join('')}</ul></section>`).join('')}`;
}

/* --------------------------------------------------- resource library */
export const topicsOf = () => [...new Set(RESOURCES.flatMap((r) => r[1]))];
export const filterResources = (term = '', topic = 'All') => RESOURCES.filter(([n, t]) => (topic === 'All' || t.includes(topic)) && n.toLowerCase().includes(term.trim().toLowerCase()));
function resources(box) {
  box.innerHTML = `<p class="muted">${RESOURCES.length} places to learn from, collected by Deva. “Checked” means the page or its listing was looked at on 1 December 2026. The rest have not been checked: they may have moved, changed, or charge money. Check age limits, fees and photo rights before joining or entering anything.</p>
    <label class="field search">Search<input type="search"></label><label class="field">Topic<select><option>All</option>${topicsOf().map((t) => `<option>${t}</option>`).join('')}</select></label><p class="found muted" aria-live="polite"></p><ul class="plain list"></ul>`;
  const draw = () => {
    const list = filterResources($('input', box).value, $('select', box).value);
    $('.found', box).textContent = `${list.length} shown.`;
    $('.list', box).innerHTML = list.map(([n, t, u]) => `<li><a href="${esc(u || web(`${n} photography`))}" target="_blank" rel="noopener noreferrer"><b>${esc(n)}</b></a><small>${t.join(', ')}${u ? '' : ' · opens a web search'} · ${CHECKED[n] ? `Checked: ${CHECKED[n]}` : 'Not checked yet'}</small></li>`).join('');
  };
  $('input', box).oninput = draw; $('select', box).onchange = draw; draw();
}

/* -------------------------------------------- syllabus and connections */
export const SYLLABUS = [ // [stage, what it covers, lessons, tools]
  ['Camera fundamentals', 'Modes, exposure, metering and focus', ['u1l1', 'u1l2', 'u1l3', 'u2l1', 'u2l2', 'u2l3', 'u2l4'], ['explore/camera']],
  ['Optics and equipment', 'Focal length, sensor size, lens faults, filters', ['u5l1', 'u5l2', 'u5l3', 'u5l4'], ['explore/focal', 'explore/faults', 'explore/nd']],
  ['Composition', 'Lines, balance, framing', ['u3l1', 'u3l2', 'u3l3', 'u3l4'], ['know/composing', 'edit/overlay', 'explore/edges']],
  ['Lighting', 'Natural light, flash, modifiers, direction', ['u4l1', 'u4l4', 'u7l1'], ['know/lightterms', 'explore/lighting', 'explore/flash']],
  ['Camera mastery', 'Manual, autofocus, raw, histograms, white balance', ['u1l4', 'u2l5', 'u4l2'], ['explore/histogram', 'explore/white', 'know/words']],
  ['Colour', 'Colour theory, grading, colour spaces', ['u4l3'], ['explore/harmony', 'know/colourspace']],
  ['Genres', 'Portrait, action, landscape and more', ['u6l1', 'u6l2', 'u6l3', 'u6l4'], ['know/playbooks', 'know/genres']],
  ['Post-processing', 'Selecting, editing, retouching', ['u7l2'], ['edit/curves', 'edit/burn']],
  ['Advanced techniques', 'Long exposure, HDR, stacking, panning', ['u2l2', 'u6l3'], ['explore/stacking', 'explore/longexposure', 'explore/shutter']],
  ['Visual storytelling', 'Series, documentary, sequencing', ['u7l4'], ['create/storyboard', 'explore/burst']],
  ['Professional practice', 'Portfolio, clients, licensing, pricing', ['u7l3'], ['work/pricing', 'work/legal', 'create/portfolio']],
  ['Creative development', 'Experiments, critique, your own style', ['u7l4'], ['explore/creative', 'create/blueprints', 'explore/anatomy']],
];
function syllabus(box, { state }) {
  box.innerHTML = `<p class="muted">Twelve stages from first camera to your own style. A stage fills as you finish its lessons.</p>${SYLLABUS.map(([name, covers, lessons, tools], i) => { const done = lessons.filter((l) => state.done[l]).length; return `<section class="panel"><h3>${i + 1}. ${name} <small class="muted">${done} of ${lessons.length} lessons</small></h3><p>${covers}</p><p class="row">${lessons.map((l) => `<a class="pill" href="#lesson/${l}"><span>${esc(LESSON_LIST.find((x) => x.id === l).title)}${state.done[l] ? ' ✓' : ''}</span></a>`).join('')}</p><p class="row">${tools.map((t) => `<a class="more" href="#${t}">${t.split('/')[1]}</a>`).join('')}</p></section>`; }).join('')}`;
}
export const CONNECTIONS = [ // [idea, [connected idea, why]...]
  ['Aperture', [['Depth of field', 'wider means less in focus'], ['Exposure', 'wider means more light'], ['Portraits', 'soft backgrounds separate people'], ['Diffraction', 'very narrow softens detail']]],
  ['Shutter speed', [['Motion', 'freezes or blurs'], ['Camera shake', 'longer lenses need faster speeds'], ['Flash', 'sync speed limits it'], ['ND filters', 'allow long times in bright light']]],
  ['ISO', [['Noise', 'higher shows more grain'], ['Dynamic range', 'usually shrinks as ISO rises'], ['Night', 'buys a usable shutter speed']]],
  ['Focal length', [['Angle of view', 'longer sees less'], ['Perspective', 'changes with distance, not with the lens itself'], ['Sensor size', 'a smaller sensor frames tighter']]],
  ['Light direction', [['Shape', 'side light shows form'], ['Texture', 'low, grazing light shows it'], ['Mood', 'backlight and shadow change the feeling']]],
  ['Colour', [['White balance', 'sets what counts as neutral'], ['Harmony', 'related or opposed hues'], ['Attention', 'a warm accent on a cool field stands out']]],
];
const connections = (box) => { box.innerHTML = `<p class="muted">No idea in photography stands alone.</p><div class="hubgrid">${CONNECTIONS.map(([idea, list]) => `<article class="panel"><h3>${idea}</h3><ul>${list.map(([to, why]) => `<li><b>${to}:</b> ${why}</li>`).join('')}</ul></article>`).join('')}</div>`; };

export const COMPOSING = [
  ['Rule of thirds', 'Place points of interest near the lines that cut the frame in three.'], ['Golden ratio', 'A slightly tighter division than thirds, about 38% and 62%.'], ['Golden spiral', 'A curve that leads the eye inwards to the subject.'], ['Leading lines', 'Lines that carry the eye into the picture.'], ['Symmetry', 'Two halves that mirror each other.'], ['Asymmetrical balance', 'A large quiet area weighed against a small strong one.'], ['Negative space', 'Empty area that gives the subject room.'], ['Frame within a frame', 'A doorway, window or branch around the subject.'], ['Foreground interest', 'Something near that starts the journey into depth.'], ['Layering', 'Foreground, middle and background each doing a job.'], ['Visual weight', 'Brightness, contrast, faces and colour pull harder.'], ['Colour harmony', 'Hues that relate or oppose on purpose.'], ['Patterns and repetition', 'Rhythm from repeated shapes.'], ['Breaking patterns', 'The one thing that differs becomes the subject.'], ['Perspective', 'Where you stand decides how things relate in size.'], ['Juxtaposition', 'Two things side by side that comment on each other.'], ['Diagonals', 'Slanted lines that suggest movement.'], ['Radial composition', 'Lines spreading from or into one point.'], ['Figure and ground', 'The subject reads clearly against what is behind.'], ['Visual hierarchy', 'First, second and third things to be seen.'], ['Depth', 'Overlap, size, haze and focus suggest distance.'], ['Minimalism', 'Remove until only what matters is left.'], ['Geometry', 'Triangles, circles and rectangles organise a frame.'], ['Subject isolation', 'Separate with focus, light, colour or space.'], ['Intentional cropping', 'Cut with purpose, not through joints by accident.'],
];
export const LIGHT_TERMS = [
  ['Hard and soft light', 'A small source gives sharp shadow edges; a large one, soft edges.'], ['Direct and indirect', 'Straight from the source, or bounced off something first.'], ['Diffusion', 'Passing light through material to make the source larger.'], ['Reflection', 'Sending light back into shadows.'], ['Fall-off', 'How quickly light fades with distance.'], ['Inverse square law', 'Double the distance from a small source and a quarter of the light arrives.'], ['Key, fill and backlight', 'Main light, shadow lifter and separator.'], ['Rembrandt', 'A small triangle of light on the shadowed cheek.'], ['Butterfly', 'High and in front, with a small shadow under the nose.'], ['Loop', 'A short nose shadow angled down to one side.'], ['Split', 'Half the face lit, half in shadow.'], ['Broad and short', 'Lighting the side of the face turned towards, or away from, the camera.'], ['High key', 'Mostly bright tones.'], ['Low key', 'Mostly dark tones.'], ['Rim light', 'A bright edge from behind.'], ['Silhouette', 'Expose for the bright background so the subject goes dark.'], ['Golden hour', 'Low, warm sun.'], ['Blue hour', 'Cool light before sunrise and after sunset.'], ['Window light', 'A large, directional soft source.'], ['Mixed lighting', 'Sources of different colour in one frame.'], ['Gels', 'Coloured filters over a light.'], ['Flash sync speed', 'The fastest normal shutter speed that works with flash.'], ['High-speed sync', 'Pulsed flash for faster shutters, at the cost of power.'], ['Modifiers', 'Softboxes, umbrellas, grids and dishes that shape light.'], ['Reflectors and diffusers', 'Cheap tools that bounce or soften what is already there.'],
];
const terms = (list, tries) => (box) => { box.innerHTML = `<p class="row">${tries.map(([href, t]) => `<a class="pill" href="#${href}"><span>${t}</span></a>`).join('')}</p><div class="scroll"><table class="ref">${list.map(([t, d]) => `<tr><th>${t}</th><td>${d}</td></tr>`).join('')}</table></div>`; };

const make = (id, name, blurb, colour, render, lessons = []) => ({ id, name, blurb, colour, render, lessons });
export const CLASS_TOOLS = [
  make('class', 'Weekly photo class', 'Ten weeks of lessons, practice, assignments and self-review.', '#2f6fed', course),
  make('blueprints', 'Recreate this shot', 'Six lighting looks with things you have at home.', '#c9953f', cardsOf('Start with the recipe, then change one thing. Never drape paper or cloth over a hot lamp.', BLUEPRINTS), ['u4l1']),
];
export const STUDY_PAGES = [
  make('playbooks', 'Field playbooks', 'Tricky light and conditions, with a starting point.', '#e2733b', cardsOf('Starting points, not rules. Adjust to what is in front of you.', PLAYBOOKS), ['u6l3']),
  make('words', 'Your camera’s words', 'Mode and focus names by brand.', '#4f93c4', words, ['u1l2']),
  make('syllabus', 'Twelve-stage syllabus', 'Every stage, its lessons and tools.', '#2f6fed', syllabus),
  make('connections', 'Connected ideas', 'How the main ideas affect each other.', '#c9953f', connections),
  make('composing', 'Composition terms', 'Twenty-five ways to arrange a frame.', '#c06c9d', terms(COMPOSING, [['edit/overlay', 'Try overlays'], ['explore/anatomy', 'Draw on a photo']])),
  make('lightterms', 'Lighting terms', 'Words for what light is doing.', '#8b90d6', terms(LIGHT_TERMS, [['explore/lighting', 'Try the lighting studio'], ['create/blueprints', 'Recreate a look']])),
  make('resources', 'Resource library', 'Search the founder’s collection by topic.', '#4f93c4', resources),
  make('elsewhere', 'Learn elsewhere', 'Free sites and channels by stage, with a suggested path.', '#5f9e7a', elsewhere),
];
