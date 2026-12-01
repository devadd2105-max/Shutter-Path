// Photo of the day: a rotating story from photography's history, plus Wikimedia Commons' live picture of the day.
import { dayKey, DAY } from './store.js';

export const commonsSrc = (file, width = 1280) => `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=${width}`;
export const commonsPage = (file) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file.replace(/ /g, '_'))}`;
const s = (file, title, year, who, story, look) => ({ file, title, year, who, story, look });

// All twelve files are marked public domain on Wikimedia Commons.
export const STORIES = [
  s('View from the Window at Le Gras, Joseph Nicéphore Niépce.jpg', 'View from the Window at Le Gras', '1827', 'Joseph Nicéphore Niépce',
    'The oldest surviving camera photograph. Niépce made it in the summer of 1827 from a high window of his estate, Le Gras, in Saint-Loup-de-Varennes, France. It is rough and hard to read, and it is where the surviving record of camera photography begins.',
    'Photograph the view from one of your own windows. Which shapes survive if you squint?'),
  s('Boulevard du Temple by Daguerre.jpg', 'Boulevard du Temple', '1838', 'Louis Daguerre',
    'A busy Paris street that looks almost empty. The exposure was so long that moving traffic left no trace. A man who stayed in one place, apparently having his boots cleaned, did register, and this is widely considered the earliest surviving photograph with a person in it.',
    'Make a long exposure of a busy place. What disappears and what stays?'),
  s('RobertCornelius.jpg', 'Self-portrait', '1839', 'Robert Cornelius',
    'Cornelius made this daguerreotype of himself in Philadelphia in 1839. It is generally accepted as the first photographic portrait of a person taken in the United States. He sits off centre, hair untidy, looking straight out.',
    'Take a self-portrait without a mirror and without centring yourself.'),
  s('Hippolyte Bayard, Self‐Portrait as a Drowned Man (Le Noyé), 1840.jpg', 'Self-Portrait as a Drowned Man', '1840', 'Hippolyte Bayard',
    'Bayard had invented his own direct positive process and showed photographs in public in June 1839, yet Daguerre got the credit. His answer was to stage himself as a drowned man, with a bitter note about being overlooked. Photography could tell a made-up story almost from the start.',
    'Stage a picture that says something that is not literally true, and caption it honestly.'),
  s('Tartan Ribbon.jpg', 'Tartan Ribbon', '1861', 'James Clerk Maxwell and Thomas Sutton',
    'To demonstrate how colour can be built from three primaries, the physicist James Clerk Maxwell had a ribbon photographed through red, green and blue filters, then projected the three images together. Your camera sensor still separates light into those three colours.',
    'Make a picture where one red, one green and one blue thing share the frame.'),
  s('The Horse in Motion.jpg', 'The Horse in Motion', '1878', 'Eadweard Muybridge',
    'Does a galloping horse ever have all four hooves off the ground? Muybridge photographed a horse in quick succession in June 1878 and showed each phase separately. It does, and the eye alone could not settle it.',
    'Use burst mode on something that moves and find the one frame your eye never saw.'),
  s('First flight2.jpg', 'First flight', '1903', 'John T. Daniels, using the Wrights’ camera',
    'On 17 December 1903 the Wright Flyer made the first sustained, controlled flight of a powered heavier-than-air aircraft. The camera had been set up in advance, so one press at the right instant recorded it.',
    'Frame an event before it happens, then wait with your finger ready.'),
  s('Lange-MigrantMother02.jpg', 'Migrant Mother', '1936', 'Dorothea Lange',
    'Lange made this in Nipomo, California, while documenting farm families for the US Resettlement Administration. A mother holds an infant while two older children press against her and turn away. It became one of the best known images of the Great Depression.',
    'Notice how the hand and the turned heads lead you to her face. Where does your eye go first in your last portrait?'),
  s('NASA-Apollo8-Dec24-Earthrise.jpg', 'Earthrise', '1968', 'William Anders, Apollo 8',
    'On 24 December 1968, in orbit around the Moon, Anders saw the Earth come up over the grey horizon and reached for a camera. The photographer Galen Rowell later called it the most influential environmental photograph ever taken.',
    'Find a view where something familiar looks small against something plain.'),
  s('Aldrin Apollo 11 original.jpg', 'Buzz Aldrin on the Moon', '1969', 'Neil Armstrong, Apollo 11',
    'Armstrong carried the camera for much of the walk, so most of the pictures show Aldrin. Look into the gold visor: the photographer is there, reflected beside the lander.',
    'Make a portrait where a reflection shows who is holding the camera.'),
  s('The Blue Marble, AS17-148-22727.jpg', 'The Blue Marble', '1972', 'Crew of Apollo 17',
    'Taken on 7 December 1972 from about 29,400 kilometres away, with the Sun behind the spacecraft so the whole face of the Earth was lit. Front light is flat, and here that is exactly what shows everything.',
    'Shoot one subject with the sun behind you, then from the side. Compare.'),
  s('Pale Blue Dot.png', 'Pale Blue Dot', '1990', 'Voyager 1',
    'On 14 February 1990, more than six billion kilometres from home, Voyager 1 looked back. The Earth is a speck in a band of scattered light. Almost the whole frame is empty, and that is the point.',
    'Use negative space until the subject is only just visible.'),
];
const dayNumber = (date) => Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY);
export const storyOfDay = (date = new Date()) => STORIES[dayNumber(date) % STORIES.length];

const onWikimedia = (u) => { try { const x = new URL(u); return x.protocol === 'https:' && x.hostname.endsWith('.wikimedia.org'); } catch { return false; } };
const text = (v) => String(v || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim().slice(0, 600);
/** Reads the feed's picture of the day, or null if anything needed for display and credit is missing. */
export function parsePicture(json) {
  const i = json?.image;
  if (!i || !onWikimedia(i.thumbnail?.source) || !onWikimedia(i.file_page)) return null;
  const licence = text(i.license?.type), artist = text(i.artist?.text);
  if (!licence) return null;
  return { src: i.thumbnail.source, page: i.file_page, artist: artist || 'Author named on the source page', licence, licenceUrl: /^https?:\/\//.test(i.license?.url || '') ? i.license.url : '', about: text(i.description?.text) };
}
const CACHE = 'shutterpath.potd';
export async function livePicture(date = new Date(), fetcher = fetch) {
  const day = dayKey(date);
  try { const hit = JSON.parse(localStorage.getItem(CACHE)); if (hit?.day === day) return hit.pic; } catch { /* no cache */ }
  try {
    const res = await fetcher(`https://api.wikimedia.org/feed/v1/wikipedia/en/featured/${day.replace(/-/g, '/')}`);
    const pic = res.ok ? parsePicture(await res.json()) : null;
    if (pic) try { localStorage.setItem(CACHE, JSON.stringify({ day, pic })); } catch { /* full or blocked */ }
    return pic;
  } catch { return null; }
}
