// Reference shelves, the knowledge exam, debates and outside links.
import { LESSON_LIST } from './content.js';
import { $, esc, shuffle } from './util.js';

const table = (heads, rows) => `<div class="scroll"><table class="ref"><tr>${heads.map((h) => `<th>${h}</th>`).join('')}</tr>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>`;
const page = (lead, heads, rows) => (box) => { box.innerHTML = `<p class="muted">${lead}</p><label class="field search">Filter<input type="search"></label>${table(heads, rows)}`; $('input', box).oninput = (e) => { const q = e.target.value.toLowerCase(); box.querySelectorAll('tr').forEach((tr, i) => { tr.hidden = i > 0 && !tr.textContent.toLowerCase().includes(q); }); }; };

export const MISTAKES = [
  ['Blurred subject', 'Shutter too slow for the movement', 'Use a faster shutter; raise ISO or open the aperture'],
  ['Everything slightly smeared', 'Camera shake', 'Faster shutter, better grip, support or stabilisation'],
  ['Sharp, but in the wrong place', 'Focus point on the wrong thing', 'Place the focus point yourself, on the eye for people'],
  ['Grainy, flat colour', 'High ISO or heavy brightening later', 'Add light, open up or slow down if the subject allows'],
  ['White sky with no detail', 'Highlights clipped', 'Expose for highlights, then lift shadows'],
  ['Dark face against a bright window', 'Meter fooled by the background', 'Exposure compensation, fill light or move the subject'],
  ['Orange or blue cast', 'White balance mismatch', 'Set white balance to the light, or correct a raw file'],
  ['Pole growing out of a head', 'Background not checked', 'Move your feet; scan the edges before pressing'],
  ['Tilted horizon', 'Camera not level', 'Use the level or gridlines'],
  ['Subject lost in clutter', 'Too much in the frame', 'Get closer, simplify, or separate with depth of field'],
  ['Red eyes', 'Flash close to the lens axis', 'Bounce the flash or move it off the camera'],
  ['Banding under indoor lights', 'Flickering light and fast or electronic shutter', 'Use anti-flicker, or match the shutter to the mains frequency'],
];
export const FORMULAS = [
  ['Exposure value (ISO 100)', 'EV = log₂(N² ÷ t)', 'N is the f-number, t is seconds'],
  ['One stop', 'Double or halve the light', 'Shutter, ISO, or f-number × 1.41'],
  ['Equivalent focal length', 'focal length × crop factor', 'Describes angle of view'],
  ['Hand-held rule of thumb', '1 ÷ (focal × crop) seconds', 'Before stabilisation'],
  ['Inverse square law', 'intensity ∝ 1 ÷ distance²', 'Small light sources'],
  ['Flash guide number', 'f-number = GN ÷ distance', 'At the stated ISO and distance unit'],
  ['500 rule', '500 ÷ (focal × crop) seconds', 'Rough limit before star trails'],
  ['ND filter', 'new time = time × 2^stops', 'A 10-stop filter is about 1000×'],
  ['Print size', 'pixels ÷ pixels per inch', 'Gives inches'],
];
const PATTERNS = [['Front or flat', 'Beside the camera, at eye height', 'Few shadows, smooth skin'], ['Butterfly', 'High and straight in front', 'Small shadow under the nose'], ['Loop', 'About 30–45° to one side, a little high', 'Short nose shadow towards the cheek'], ['Rembrandt', 'About 45–60° to the side, high', 'Triangle of light on the far cheek'], ['Split', '90° to the side', 'Half the face lit'], ['Broad', 'Lights the side of the face nearer the camera', 'Face looks wider'], ['Short', 'Lights the side turned away from the camera', 'More shape, slimmer look'], ['Rim', 'Behind the subject', 'Bright outline'], ['Clamshell', 'Above in front, fill or reflector below', 'Soft beauty light']];
const MOVEMENTS = [['Pictorialism', 'about 1885–1915', 'Soft, painterly pictures to argue photography is art'], ['Straight photography', '1910s–1930s', 'Sharp, unmanipulated description'], ['New Vision', '1920s', 'Odd angles, photograms, experiment'], ['Documentary', '1930s onwards', 'Records social conditions'], ['Humanist and street', 'mid 20th century', 'Everyday life, timing'], ['New Topographics', '1975 exhibition', 'Plain views of altered landscape'], ['Colour as art', '1970s', 'Colour accepted by major museums'], ['Conceptual and staged', '1960s onwards', 'The idea leads the picture']];
const CAMERAS = [['1839', 'Daguerreotype outfits', 'First process sold to the public'], ['1888', 'The Kodak', 'Roll film for everyone; the company processed it'], ['1925', 'Leica I', 'Made 35 mm still photography practical'], ['1929', 'Rolleiflex', 'Classic twin-lens reflex'], ['1959', 'Nikon F', 'Professional 35 mm SLR system'], ['1972', 'Polaroid SX-70', 'Folding instant SLR'], ['1977', 'Konica C35 AF', 'Early mass-produced autofocus compact'], ['1999', 'Nikon D1', 'Digital SLR built by a camera maker for professionals'], ['2005', 'Canon EOS 5D', 'Much cheaper full-frame digital']];
const GENRE_TABLE = [['Portrait', 'Expression and light', '1/200, f/2–4', 'Consent and comfort'], ['Sport', 'Timing', '1/1000 or faster', 'Venue rules'], ['Landscape', 'Light and depth', 'f/8–11, tripod', 'Respect access and nature'], ['Street', 'Moment and context', '1/250–1/500, f/5.6–8', 'Local law and dignity'], ['Macro', 'Focus precision', 'f/8–11, extra light', 'Do not harm subjects'], ['Night', 'Stability', 'Tripod, long shutter', 'Personal safety'], ['Wildlife', 'Patience', '1/1000+, long lens', 'Keep your distance'], ['Product', 'Control', 'f/8, soft light', 'Honest representation']];
const EXPORTS = [['Web and social', 'JPEG, sRGB, long edge about 2048 px, quality about 80'], ['Print at a lab', 'JPEG or TIFF at about 300 ppi, in the colour profile the lab asks for'], ['Client delivery', 'Full-size JPEG, sRGB unless agreed otherwise'], ['Archive', 'Keep the raw file; add a 16-bit TIFF for finished masterworks'], ['Before sharing', 'Remove location data you do not want to give away']];
const PRINT = [['1', 'Calibrate or at least check your screen brightness'], ['2', 'Check size against pixels in the print calculator'], ['3', 'Soft-proof with the paper profile if your editor can'], ['4', 'Brighten slightly: paper does not glow'], ['5', 'Sharpen for the final size'], ['6', 'Order one small test before a large print']];
const BATCH = [['Cull first', 'Never edit pictures you will not use'], ['Group by light', 'Edit one, then copy settings across that group'], ['Check each', 'Fix exposure and crop individually'], ['Consistency pass', 'View the set as thumbnails and even out outliers'], ['Export and back up', 'Same settings and naming for the whole job']];
const ARTISTIC = [['Abstract', 'Remove the clues that say what it is; keep line, colour, texture'], ['Minimalism', 'One subject, large calm space'], ['Shadow art', 'Make the shadow the subject; use one hard light'], ['Reflections', 'Get low near water; angle out your own reflection in glass'], ['Prism', 'Hold glass near the edge of the lens; never look at the sun through it'], ['Surreal', 'Plan one impossible idea and shoot parts under matching light'], ['Experimental macro', 'Textures, droplets, frost, oil on water'], ['Intentional movement', 'Shutter around 1/4 s and move the camera smoothly'], ['Colour relationships', 'Choose complementary or neighbouring hues before you shoot']];
const MYTHS = [['More megapixels means a better camera', 'Not by itself: lens, light, sensor size and technique matter'], ['ISO changes how much light hits the sensor', 'It does not; it changes how the signal is amplified or rendered'], ['f/22 gives the sharpest picture', 'Diffraction usually softens very small apertures'], ['Longer lenses compress perspective', 'Camera distance sets perspective; the lens crops it'], ['Never shoot into the sun', 'Backlight can be beautiful; never view the sun through optics'], ['Rule of thirds is a law', 'It is one useful starting point']];

/* ------------------------------------------------------------ the exam */
export const examBank = () => LESSON_LIST.flatMap((l) => l.ex).filter((e) => e.t === 'mc' || e.t === 'tf')
  .map((e) => (e.t === 'tf' ? { q: e.q, options: ['True', 'False'], answer: e.a ? 'True' : 'False', why: e.why } : { q: e.q, options: [e.a, ...e.wrong], answer: e.a, why: e.why }));
function exam(box, { state, persist }) {
  const start = () => {
    const paper = shuffle(examBank()).slice(0, 20).map((p) => ({ ...p, options: p.options.length > 2 ? shuffle(p.options) : p.options }));
    const ends = Date.now() + 10 * 60000;
    box.innerHTML = `<p class="panel clock" aria-live="off"></p><form>${paper.map((p, i) => `<fieldset class="panel"><legend>${i + 1}. ${esc(p.q)}</legend>${p.options.map((o) => `<label class="tick"><input type="radio" name="q${i}" value="${esc(o)}"> ${esc(o)}</label>`).join('')}</fieldset>`).join('')}<button class="btn primary">Hand in</button></form>`;
    const form = $('form', box);
    const finish = () => {
      clearInterval(timer);
      const d = new FormData(form), right = paper.filter((p, i) => d.get(`q${i}`) === p.answer).length;
      state.exam = { best: Math.max(right, state.exam?.best || 0), last: right }; persist();
      box.innerHTML = `<div class="panel"><p class="big-text">${right} of ${paper.length}</p><p>Best so far: ${state.exam.best}. A self-check, not a qualification.</p><button type="button" class="btn" data-again>Another paper</button></div>${paper.map((p, i) => `<div class="panel"><b>${esc(p.q)}</b><p>${d.get(`q${i}`) === p.answer ? '✓' : '✗'} Answer: ${esc(p.answer)}. ${esc(p.why || '')}</p></div>`).join('')}`;
      $('[data-again]', box).onclick = start; window.scrollTo(0, 0);
    };
    const timer = setInterval(() => { if (!form.isConnected) return clearInterval(timer); const left = Math.max(0, Math.round((ends - Date.now()) / 1000)); $('.clock', box).textContent = `Time left ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; if (!left) finish(); }, 500);
    form.onsubmit = (e) => { e.preventDefault(); finish(); };
  };
  box.innerHTML = `<div class="panel"><p>20 questions, 10 minutes, drawn from every lesson.${state.exam ? ` Best so far: ${state.exam.best}.` : ''}</p><button type="button" class="btn primary" data-start>Start the exam</button></div>`;
  $('[data-start]', box).onclick = start;
}

const DEBATES = [['Is a heavily edited photograph still a photograph?', 'Photography has always involved choices in the darkroom.', 'Past a point it becomes illustration and viewers should be told.'], ['Should street photographers ask first?', 'Asking respects people’s control of their image.', 'Asking destroys the unposed moment the genre records.'], ['Can a technically flawed picture be great?', 'Feeling and timing matter more than sharpness.', 'Flaws distract unless they are clearly chosen.'], ['Should news pictures ever be staged?', 'Never: trust depends on it.', 'A clearly labelled portrait is staged and honest.'], ['Do rules of composition help beginners?', 'They give a place to start.', 'They can stop people looking for themselves.']];
function debate(box, { state, persist }) {
  box.innerHTML = `<p class="muted">Take a side, then argue the other. Your notes stay on this device; there is no public forum.</p>${DEBATES.map(([q, a, b], i) => `<section class="panel"><h3>${q}</h3><p><b>One view:</b> ${a}</p><p><b>Another:</b> ${b}</p><label class="note">Your argument<textarea data-i="${i}" maxlength="2000">${esc(state.debate?.[i] || '')}</textarea></label></section>`).join('')}`;
  box.oninput = (e) => { const i = e.target.dataset.i; if (i === undefined) return; (state.debate ||= {})[i] = e.target.value; persist(); };
}

const out = (lead, items) => (box) => { box.innerHTML = `<p class="panel">${lead}</p><div class="hubgrid">${items.map(([name, url, text]) => `<a class="hubcard" href="${url}" target="_blank" rel="noopener noreferrer" style="--g:var(--orange)"><p class="kicker">Opens another site</p><h3>${name}</h3><p>${text}</p></a>`).join('')}</div>`; };
const research = out('These are links to outside sources. Shutterpath does not copy, rank or check their content.', [
  ['arXiv: image and video processing', 'https://arxiv.org/list/eess.IV/recent', 'Recent research preprints, not peer reviewed.'],
  ['Google Scholar: computational photography', 'https://scholar.google.com/scholar?q=computational+photography', 'Academic papers.'],
  ['Google Patents: camera lenses', 'https://patents.google.com/?q=camera+lens', 'How lens and camera ideas are protected.'],
  ['Photons to Photos', 'https://www.photonstophotos.net/', 'Independent sensor measurements.'],
  ['Cambridge in Colour', 'https://www.cambridgeincolour.com/', 'Long technical tutorials.'],
]);
const apps = out('Links only. Shutterpath is not affiliated with these services, cannot control them and receives no data from them. To move a picture, use your share sheet or file picker.', [
  ['Adobe Lightroom', 'https://www.adobe.com/products/photoshop-lightroom.html', 'Library and raw editing.'],
  ['Adobe Photoshop', 'https://www.adobe.com/products/photoshop.html', 'Layers and compositing.'],
  ['PhotoPills', 'https://www.photopills.com/', 'Sun, moon and night sky planning.'],
  ['Google Photos', 'https://photos.google.com/', 'Your library; pick files from it when analysing.'],
  ['Canva', 'https://www.canva.com/', 'Layouts for your pictures.'],
  ['Flickr', 'https://www.flickr.com/', 'Sharing and groups.'],
]);

/* ------------------------------------------------------------ colour spaces */
// CIE 1931 xy primaries (red, green, blue).
export const GAMUTS = {
  sRGB: [[0.64, 0.33], [0.3, 0.6], [0.15, 0.06]],
  'Display P3': [[0.68, 0.32], [0.265, 0.69], [0.15, 0.06]],
  'Adobe RGB': [[0.64, 0.33], [0.21, 0.71], [0.15, 0.06]],
  'Rec. 2020': [[0.708, 0.292], [0.17, 0.797], [0.131, 0.046]],
};
export const area = ([[ax, ay], [bx, by], [cx, cy]]) => Math.abs(ax * (by - cy) + bx * (cy - ay) + cx * (ay - by)) / 2;
const INK = { sRGB: '#e8e8ea', 'Display P3': '#d25555', 'Adobe RGB': '#5f9e7a', 'Rec. 2020': '#8b90d6' };
function colourSpaces(box) {
  const wide = matchMedia('(color-gamut: p3)').matches, can = CSS.supports('color', 'color(display-p3 1 0 0)');
  const xy = ([x, y]) => `${(x * 400).toFixed(1)},${(340 - y * 400).toFixed(1)}`;
  const swatches = [['Red', '1 0 0'], ['Green', '0 1 0'], ['Blue', '0 0 1'], ['Orange', '1 0.5 0'], ['Teal', '0 0.8 0.7'], ['Magenta', '1 0 0.8']];
  const srgb = (c) => `rgb(${c.split(' ').map((v) => Math.round(v * 255)).join(' ')})`;
  box.innerHTML = `<p class="panel"><b>${wide && can ? 'This screen reports a wide (P3) range, so the two halves below should differ.' : 'This screen or browser does not report a wide (P3) range, so the two halves below may look the same. Try a recent phone or a wide-gamut monitor.'}</b></p>
    ${can ? `<div class="gamutpairs">${swatches.map(([n, c]) => `<figure><div><span style="background:${srgb(c)}"></span><span style="background:color(display-p3 ${c})"></span></div><figcaption>${n}: sRGB · P3</figcaption></figure>`).join('')}</div>` : ''}
    <svg class="gamut" viewBox="0 0 340 340" role="img" aria-label="Triangles showing the range of four colour spaces">${Object.entries(GAMUTS).map(([n, g]) => `<polygon points="${g.map(xy).join(' ')}" fill="none" stroke="${n === 'sRGB' ? 'var(--ink)' : INK[n]}" stroke-width="2"/>`).join('')}<circle cx="${0.3127 * 400}" cy="${340 - 0.329 * 400}" r="4" fill="var(--ink)"/></svg>
    ${table(['Space', 'Triangle area against sRGB', 'Where you meet it'], Object.entries(GAMUTS).map(([n, g]) => [`<span style="border-bottom:3px solid ${n === 'sRGB' ? 'var(--ink)' : INK[n]}">${n}</span>`, `${Math.round(area(g) / area(GAMUTS.sRGB) * 100)}%`, { sRGB: 'Web and most sharing', 'Display P3': 'Many recent phones and laptops', 'Adobe RGB': 'Some print workflows', 'Rec. 2020': 'HDR video standard; few screens cover it' }[n]]))}
    <p class="muted">The diagram plots primaries on the CIE 1931 chart; its areas are not equal steps of what the eye sees. Colour-managed software and the screen’s settings affect what you see. For the web, export sRGB unless you know the viewer can show more.</p>`;
}

/* ------------------------------------------- camera and lens specifications */
// PetaPixel keeps its own database. We send the learner there and copy none of it.
export const PIXELMETER = 'https://petapixel.com/pixelmeter/';
export const specSearch = (model) => `https://www.google.com/search?q=${encodeURIComponent(`site:petapixel.com/pixelmeter ${model.trim()}`)}`;
function gear(box, { state }) {
  const p = state.profile || {};
  const mine = (p.cameras || []).filter((c) => c.brand !== 'Phone' && c.model).map((c) => `${c.brand} ${c.model}`);
  const out = (href, text) => `<a class="btn" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(text)}</a>`;
  box.innerHTML = `<p class="panel">Specifications, reviewer scores and side-by-side comparisons are on PetaPixel’s PixelMeter. These links open other sites. Shutterpath is not affiliated with PetaPixel and does not copy its data. Confirm important figures with the maker.</p>
    <div class="row">${out(PIXELMETER, 'Open PixelMeter')}</div>
    <form class="row profile"><label class="field">Camera or lens<input name="model" required maxlength="80" placeholder="Sigma 18-50mm f/2.8"></label><button class="btn primary">Find it</button></form><div class="row found" aria-live="polite"></div>
    ${mine.length ? `<section class="panel"><h3>Your cameras</h3><div class="row">${mine.map((m) => out(specSearch(m), m)).join('')}</div></section>` : '<p class="muted">Add your camera to your <a href="#you">profile</a> to get a shortcut here.</p>'}
    <p class="muted">Searching sends the model name to Google, limited to PixelMeter pages.</p>`;
  $('form', box).onsubmit = (e) => { e.preventDefault(); const m = new FormData(e.target).get('model').trim(); if (m) $('.found', box).innerHTML = out(specSearch(m), `Search PixelMeter for ${m}`); };
}

const make = (id, name, blurb, colour, render, lessons = []) => ({ id, name, blurb, colour, render, lessons });
export const SHELVES = [
  make('exam', 'Knowledge exam', '20 questions against the clock.', '#d25555', exam),
  make('mistakes', 'Common mistakes', 'What went wrong and how to fix it.', '#e2733b', page('The usual problems and their fixes.', ['What you see', 'Likely cause', 'Fix'], MISTAKES)),
  make('formulas', 'Formula collection', 'The sums behind exposure and optics.', '#c9953f', page('Approximations used across photography.', ['Name', 'Formula', 'Note'], FORMULAS)),
  make('patterns', 'Lighting patterns', 'Where the light goes and what it does.', '#8b90d6', page('Angles are typical, not exact.', ['Pattern', 'Light position', 'Result'], PATTERNS), ['u4l4']),
  make('genres', 'Genres compared', 'Priorities and starting settings.', '#5f9e7a', page('Starting points only; light decides.', ['Genre', 'Priority', 'Start with', 'Care'], GENRE_TABLE)),
  make('artistic', 'Experimental and artistic', 'Abstract, shadow, prism, surreal and more.', '#c06c9d', page('One way into each.', ['Approach', 'Try this'], ARTISTIC)),
  make('movements', 'Styles and movements', 'How ideas about photographs changed.', '#4f93c4', page('Dates are approximate.', ['Movement', 'When', 'Idea'], MOVEMENTS)),
  make('cameras', 'Historical cameras', 'Landmarks from plates to digital.', '#c9953f', page('A short selection.', ['Year', 'Camera', 'Why it mattered'], CAMERAS)),
  make('myths', 'Mythbusters', 'Popular claims, checked.', '#d25555', page('Common beliefs and what is closer to true.', ['Claim', 'Closer to true'], MYTHS)),
  make('export', 'Export settings', 'Web, print, delivery and archive.', '#5f9e7a', page('Check what the destination asks for.', ['Use', 'Settings'], EXPORTS), ['u7l2']),
  make('printing', 'Print preparation', 'Six steps before you pay for a print.', '#8b90d6', page('In order.', ['Step', 'Do'], PRINT), ['u7l2']),
  make('batch', 'Batch editing workflow', 'Edit a whole shoot consistently.', '#4f93c4', page('A reliable order.', ['Step', 'Why'], BATCH), ['u7l2']),
  make('debate', 'Debate club', 'Argue both sides of a real question.', '#e2733b', debate),
  make('research', 'Research sources', 'Papers, patents and measurements.', '#c06c9d', research),
  make('colourspace', 'Colour space comparison', 'sRGB against wider ranges, on your screen.', '#c06c9d', colourSpaces, ['u4l3']),
  make('gear', 'Camera and lens specs', 'Look them up on PetaPixel’s PixelMeter.', '#4f93c4', gear),
  make('apps', 'Other photography apps', 'Honest links, no pretend integration.', '#9a9a9a', apps),
];
