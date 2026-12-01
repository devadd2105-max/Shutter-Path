// Live look-ups from services that need no key. Nothing is requested until the learner presses a button.
import { $, esc } from './util.js';

const web = (u) => (typeof u === 'string' && u.startsWith('https://') ? u : '');
const text = (html) => new DOMParser().parseFromString(String(html || ''), 'text/html').body.textContent.trim().slice(0, 100);
async function json(url) { const r = await fetch(url, { signal: AbortSignal.timeout(12000) }); if (!r.ok) throw new Error(r.status); return r.json(); }
const q = encodeURIComponent;
export const FREE = /^(cc0|public domain|pd|cc by(-sa)? ?\d|cc by(-sa)?$)/i;

export const SOURCES = {
  commons: ['Wikimedia Commons', async (term) => {
    const d = await json(`https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=18&gsrsearch=${q(`${term} filetype:bitmap`)}&prop=imageinfo&iiprop=url%7Cextmetadata&iiurlwidth=400`);
    return Object.values(d.query?.pages || {}).map((p) => { const i = p.imageinfo?.[0] || {}, m = i.extmetadata || {}; return { title: p.title.replace(/^File:|\.\w+$/g, ''), by: text(m.Artist?.value), licence: m.LicenseShortName?.value || '', img: i.thumburl, page: i.descriptionurl }; }).filter((x) => FREE.test(x.licence));
  }],
  nasa: ['NASA image library', async (term) => {
    const d = await json(`https://images-api.nasa.gov/search?media_type=image&page_size=12&q=${q(term)}`);
    return (d.collection?.items || []).slice(0, 12).map((i) => { const m = i.data?.[0] || {}; return { title: m.title, by: m.photographer || m.secondary_creator || `NASA ${m.center || ''}`, licence: 'NASA media: check the source page', img: i.links?.[0]?.href, page: `https://images.nasa.gov/details/${q(m.nasa_id || '')}` }; });
  }],
  met: ['The Met collection', async (term) => {
    const d = await json(`https://collectionapi.metmuseum.org/public/collection/v1/search?hasImages=true&q=${q(term)}`);
    const found = await Promise.all((d.objectIDs || []).slice(0, 24).map((id) => json(`https://collectionapi.metmuseum.org/public/collection/v1/objects/${+id}`).catch(() => null)));
    return found.filter((o) => o?.isPublicDomain && o.primaryImageSmall).slice(0, 12).map((o) => ({ title: o.title, by: o.artistDisplayName, licence: 'Public domain (Met Open Access)', img: o.primaryImageSmall, page: o.objectURL }));
  }],
  artic: ['Art Institute of Chicago', async (term) => {
    const d = await json(`https://api.artic.edu/api/v1/artworks/search?q=${q(term)}&query%5Bterm%5D%5Bis_public_domain%5D=true&limit=12&fields=id,title,artist_title,image_id`);
    return (d.data || []).filter((a) => a.image_id).map((a) => ({ title: a.title, by: a.artist_title, licence: 'Public domain', img: `https://www.artic.edu/iiif/2/${q(a.image_id)}/full/400,/0/default.jpg`, page: `https://www.artic.edu/artworks/${+a.id}` }));
  }],
};

function references(box) {
  box.innerHTML = `<p class="muted">Searches the collection you choose, live. Your search words go to that service. Only pictures marked free or public domain are shown where the service says so.</p>
    <form class="row profile"><label class="field">Collection<select name="source">${Object.entries(SOURCES).map(([k, [n]]) => `<option value="${k}">${n}</option>`).join('')}</select></label><label class="field">Search for<input name="term" required maxlength="80" placeholder="window light portrait"></label><button class="btn primary">Search</button></form><p class="reading" aria-live="polite"></p><div class="refs"></div>`;
  $('form', box).onsubmit = async (e) => {
    e.preventDefault(); const d = new FormData(e.target), say = $('.reading', box), out = $('.refs', box);
    say.textContent = 'Searching…'; out.innerHTML = '';
    try {
      const found = (await SOURCES[d.get('source')][1](d.get('term'))).filter((x) => web(x.img) && web(x.page));
      say.textContent = found.length ? `${found.length} results` : 'Nothing found. Try simpler words.';
      out.innerHTML = found.map((x) => `<figure class="panel"><img src="${esc(x.img)}" alt="${esc(x.title)}" loading="lazy" referrerpolicy="no-referrer"><figcaption><a href="${esc(x.page)}" target="_blank" rel="noopener noreferrer">${esc(x.title)}</a><br>${esc(x.by || 'Unknown maker')} · ${esc(x.licence)}</figcaption></figure>`).join('');
    } catch { say.textContent = 'Could not reach that service. Check your connection and try again.'; }
  };
}

export const sky = (cloud) => (cloud < 20 ? 'clear: hard, directional light' : cloud < 70 ? 'some cloud: often the most interesting sunsets' : 'mostly cloud: soft, even light');
export function forecastRows(d) {
  return d.daily.time.map((day, i) => {
    const set = d.daily.sunset[i], at = d.hourly.time.indexOf(`${set.slice(0, 13)}:00`), cloud = d.hourly.cloud_cover[at] ?? null;
    return { day, sunrise: d.daily.sunrise[i].slice(11), sunset: set.slice(11), rain: d.daily.precipitation_probability_max[i], wind: d.daily.wind_speed_10m_max[i], cloud };
  });
}
function weather(box) {
  box.innerHTML = `<p class="muted">A seven-day outlook for a place you type. Your device location is never read. Pressing the button sends the place name to Open-Meteo.</p>
    <form class="row profile"><label class="field">Town or city<input name="place" required maxlength="80" placeholder="Singapore"></label><button class="btn primary">Get the forecast</button></form><p class="reading" aria-live="polite"></p><div class="out"></div>
    <p class="muted">Weather data by <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo.com</a> (CC BY 4.0).</p>`;
  $('form', box).onsubmit = async (e) => {
    e.preventDefault(); const say = $('.reading', box), out = $('.out', box); say.textContent = 'Looking…'; out.innerHTML = '';
    try {
      const g = (await json(`https://geocoding-api.open-meteo.com/v1/search?count=1&name=${q(new FormData(e.target).get('place'))}`)).results?.[0];
      if (!g) { say.textContent = 'Place not found.'; return; }
      const rows = forecastRows(await json(`https://api.open-meteo.com/v1/forecast?latitude=${+g.latitude}&longitude=${+g.longitude}&timezone=auto&forecast_days=7&daily=sunrise,sunset,precipitation_probability_max,wind_speed_10m_max&hourly=cloud_cover`));
      say.textContent = `${g.name}, ${g.country || ''}`;
      out.innerHTML = rows.map((r) => `<div class="panel"><b>${esc(r.day)}</b><p>Sunrise ${esc(r.sunrise)} · sunset ${esc(r.sunset)}</p><p>Rain chance ${esc(r.rain ?? '–')}% · wind up to ${esc(r.wind)} km/h</p><p>${r.cloud === null ? '' : `At sunset, ${sky(+r.cloud)} (${esc(r.cloud)}% cloud)`}</p></div>`).join('');
    } catch { say.textContent = 'Could not reach the weather service. Try again later.'; }
  };
}
const make = (id, name, blurb, colour, render, lessons = []) => ({ id, name, blurb, colour, render, lessons });
export const ONLINE = [
  make('references', 'Reference search', 'Commons, NASA, the Met and Chicago, live.', '#4f93c4', references, ['u3l1']),
  make('weather', 'Shoot weather', 'Seven days of sun, cloud and rain.', '#c9953f', weather, ['u4l1']),
];
