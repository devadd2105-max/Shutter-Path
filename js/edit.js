// The Edit pillar. Shutterpath teaches editing and hands pictures to other apps; it does not control them.
import { sourcePicker } from './tools.js';
import { measure } from './measure.js';
import { addXp, dayKey } from './store.js';
import { record } from './engine.js';
import { $, esc } from './util.js';

const STORE = [['Snapseed for Android', 'https://play.google.com/store/apps/details?id=com.niksoftware.snapseed'], ['Snapseed for iPhone and iPad', 'https://apps.apple.com/app/439438619']];
export const ACADEMY = [ // [tool, what it teaches, assignment]
  ['Adjust (Tune Image)', 'Global brightness, contrast, highlights and shadows.', 'Rescue an under-exposed picture without crushing its blacks.'],
  ['White Balance', 'Colour temperature and tint.', 'Make one frame neutral, then make a warmer version on purpose.'],
  ['Crop, Rotate and Perspective', 'Framing and straight lines.', 'Straighten a leaning building and crop to 4:5.'],
  ['Curves', 'Contrast by tonal region.', 'Make a gentle S-curve, then a faded look, and compare.'],
  ['Selective', 'Local changes around a control point.', 'Brighten a face without changing the background.'],
  ['Brush', 'Painted dodge, burn, warmth and saturation.', 'Lead the eye by burning the corners.'],
  ['Details', 'Structure and sharpening.', 'Sharpen eyes only; watch for halos.'],
  ['Healing', 'Removing small distractions.', 'Remove litter. Never alter a news picture.'],
  ['Film, black and white tools and Looks', 'Style, applied consistently.', 'Give five pictures one shared look.'],
];
export const RECIPES = [ // [name, intent, steps]
  ['Clean and natural', 'Faithful colour, gentle contrast.', ['Set white balance on something neutral', 'Lift shadows a little, protect highlights', 'Add a small amount of contrast', 'Sharpen lightly at the end']],
  ['Warm golden portrait', 'Soft warmth, skin still believable.', ['Warm the white balance slightly', 'Lower highlights', 'Brighten the face selectively', 'Reduce clarity or structure on skin']],
  ['High-contrast black and white', 'Graphic shapes.', ['Convert with a red filter for dark skies', 'Deepen blacks with a curve', 'Burn the edges', 'Check detail survives where it matters']],
  ['Moody blue hour', 'Cool shadows, warm lights.', ['Cool the white balance', 'Pull exposure down a little', 'Keep lamps warm with a local adjustment', 'Reduce noise in the sky']],
  ['Faded film', 'Lifted blacks and quiet colour.', ['Raise the black point of the curve', 'Lower saturation slightly', 'Add fine grain', 'Use the same values across the set']],
  ['Bright food', 'Fresh and clean.', ['Neutralise the white balance', 'Raise exposure carefully', 'Boost one or two food colours only', 'Remove crumbs that distract']],
];
const academy = (box, { state, persist }) => {
  box.innerHTML = `<p class="muted">Tool names follow Snapseed. Menus differ between versions and platforms. Shutterpath is not affiliated with Snapseed and cannot control it: you make the edits yourself.</p><p class="row">${STORE.map(([n, u]) => `<a class="btn" href="${u}" target="_blank" rel="noopener">${n}</a>`).join('')}</p>
    <ol class="academy">${ACADEMY.map(([tool, what, job], i) => `<li class="panel"><h3>${tool}</h3><p>${what}</p><p><b>Assignment:</b> ${job}</p><label class="tick"><input type="checkbox" data-i="${i}" ${state.academy?.includes(i) ? 'checked' : ''}> I have done it</label></li>`).join('')}</ol>
    <p class="muted">The same ideas apply in Lightroom, Photoshop, Capture One, Darktable or your phone’s editor.</p>`;
  box.onchange = (e) => { const i = +e.target.dataset.i, list = new Set(state.academy || []); if (e.target.checked) { list.add(i); addXp(state, 3); } else list.delete(i); state.academy = [...list]; record(state, 'editing', e.target.checked); persist(); };
};
const recipes = (box) => { box.innerHTML = `<div class="hubgrid">${RECIPES.map(([n, intent, steps]) => `<article class="panel"><h3>${n}</h3><p>${intent}</p><ol>${steps.map((s) => `<li>${s}</li>`).join('')}</ol></article>`).join('')}</div><p class="muted">Starting points, not presets. Judge each picture.</p>`; };

/** Plain statements of what changed between two sets of measurements. */
export function changes(a, b) {
  const out = [], say = (d, up, down, min) => { if (Math.abs(d) >= min) out.push(d > 0 ? up : down); };
  say(b.mean - a.mean, 'Brighter overall', 'Darker overall', 6); say(b.contrast - a.contrast, 'More contrast', 'Less contrast', 4);
  say(b.warmth - a.warmth, 'Warmer', 'Cooler', 6); say(b.white - a.white, 'More highlights clipped to white', 'Highlights recovered', 0.01);
  say(b.black - a.black, 'More shadows clipped to black', 'Shadows opened', 0.02); say(Math.sqrt(b.sharp) - Math.sqrt(a.sharp), 'More edge sharpness', 'Softer', 2);
  return out.length ? out : ['No large measurable change'];
}
function compare(box, { state, persist }) {
  box.innerHTML = `<p class="muted">Bring back the original and your edit. Drag the divider, read what changed and note why. Neither picture leaves this device.</p>
    <div class="picker"><label class="btn">Original<input type="file" accept="image/*" class="sr" data-n="0"></label><label class="btn">Edited<input type="file" accept="image/*" class="sr" data-n="1"></label></div>
    <div class="wipe" hidden><canvas></canvas><input type="range" min="0" max="100" value="50" aria-label="Divider"></div><ul class="plain changes" aria-live="polite"></ul>
    <div class="note" hidden><label class="field">What did you change, and why?<textarea maxlength="400"></textarea></label><button type="button" class="btn primary">Save to editing journal</button></div><ul class="plain entries"></ul>`;
  const pics = [null, null], c = $('canvas', box), g = c.getContext('2d', { willReadFrequently: true });
  let found = [];
  const draw = () => { const at = +$('input[type=range]', box).value / 100 * c.width; g.drawImage(pics[1], 0, 0, c.width, c.height); g.save(); g.beginPath(); g.rect(0, 0, at, c.height); g.clip(); g.drawImage(pics[0], 0, 0, c.width, c.height); g.restore(); g.fillStyle = '#fff'; g.fillRect(at - 1, 0, 2, c.height); };
  const entries = () => { $('.entries', box).innerHTML = [...(state.edits || [])].reverse().map((x) => `<li><b>${esc(x.date)}</b><small>${esc(x.note)} (${esc(x.changes.join(', '))})</small></li>`).join(''); };
  box.querySelectorAll('input[type=file]').forEach((input) => { input.onchange = async () => {
    if (!input.files[0]) return;
    try { pics[+input.dataset.n] = await createImageBitmap(input.files[0]); } catch { return; }
    if (!pics[0] || !pics[1]) return;
    c.width = Math.min(800, pics[0].width); c.height = Math.round(c.width * pics[0].height / pics[0].width);
    const stats = pics.map((p) => { const t = Object.assign(document.createElement('canvas'), { width: 400, height: Math.max(8, Math.round(400 * p.height / p.width)) }), tg = t.getContext('2d', { willReadFrequently: true }); tg.drawImage(p, 0, 0, t.width, t.height); return measure(tg.getImageData(0, 0, t.width, t.height).data, t.width, t.height); });
    found = changes(stats[0], stats[1]); $('.wipe', box).hidden = false; $('.note', box).hidden = false; draw();
    $('.changes', box).innerHTML = found.map((x) => `<li>${x}</li>`).join('');
  }; });
  $('input[type=range]', box).oninput = draw;
  $('.note button', box).onclick = () => { (state.edits ||= []).push({ date: dayKey(Date.now()), note: $('textarea', box).value.trim(), changes: found }); addXp(state, 3); persist(); $('textarea', box).value = ''; entries(); };
  entries();
}
function handoff(box) {
  sourcePicker(box, 'Send a picture to your editing app through your phone’s share sheet.', (area, source) => {
    area.innerHTML = '<figure class="stage"></figure><button type="button" class="btn primary">Share to an app</button><p class="feedback" aria-live="polite">Pick Snapseed, Lightroom or any editor in the share sheet. This shares a copy without camera data; for full quality, open the original from your gallery.</p>';
    const c = Object.assign(document.createElement('canvas'), { width: source.width, height: source.height }); c.getContext('2d').drawImage(source, 0, 0); $('.stage', area).append(c);
    $('button', area).onclick = () => c.toBlob(async (blob) => {
      const file = new File([blob], 'shutterpath.jpg', { type: 'image/jpeg' });
      if (!navigator.canShare?.({ files: [file] })) { $('.feedback', area).textContent = 'This browser cannot share files. Open the picture directly in your editor instead.'; return; }
      try { await navigator.share({ files: [file] }); } catch { /* the person closed the share sheet */ }
    }, 'image/jpeg', 0.95);
  });
}
const make = (id, name, blurb, colour, render, lessons = ['u7l2']) => ({ id, name, blurb, colour, render, lessons });
export const EDITING_TOOLS = [
  make('academy', 'Snapseed academy', 'Nine tools, nine assignments.', '#5f9e7a', academy),
  make('recipes', 'Editing recipes', 'Looks explained step by step.', '#c9953f', recipes),
  make('compare', 'Before and after, with journal', 'Bring back your edit and see what changed.', '#8b90d6', compare),
  make('handoff', 'Send to an editor', 'Share a photo to Snapseed or Lightroom.', '#4f93c4', handoff),
];
