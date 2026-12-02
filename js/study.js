// Starting points and people worth studying. Settings are places to begin, not rules.
export const SHEETS = [ // [scene, aperture, shutter, ISO, tip]
  ['Window-light portrait', 'f/2 to f/2.8', '1/200 s', '100 to 800', 'Turn the face slightly toward the window.'],
  ['Group portrait', 'f/4 to f/5.6', '1/200 s', 'Auto', 'Keep faces roughly the same distance from you.'],
  ['Street', 'f/5.6 to f/8', '1/500 s', 'Auto', 'Set it before you need it, then watch.'],
  ['Landscape', 'f/8 to f/11', 'As metered', '100', 'Look for a foreground, not only a view.'],
  ['Sport', 'f/2.8 to f/4', '1/1000 s or faster', '800 to 3200', 'Use continuous focus and short bursts.'],
  ['Birds in flight', 'f/5.6', '1/2000 s', 'Auto', 'Track before and after you press.'],
  ['Panning', 'f/8', '1/30 to 1/60 s', '100', 'Turn from the hips and follow through.'],
  ['Silky water', 'f/11', '1/2 to 2 s', '100', 'Needs a tripod, and often a neutral density filter.'],
  ['City at night', 'f/8', '2 to 15 s', '100', 'Tripod and self-timer.'],
  ['Stars', 'Widest you have', '10 to 20 s', '1600 to 3200', 'Wide lens, dark sky, manual focus.'],
  ['Indoor event', 'f/2.8', '1/200 s', '1600 to 3200', 'Shoot raw so white balance can be fixed.'],
  ['Food by a window', 'f/2.8 to f/4', '1/125 s', '100 to 800', 'Side or back light shows texture.'],
];
export const GENRE_GROUPS = [ // [id, name, outline colour]
  ['street', 'Street', '#2f6fed'], ['documentary', 'Documentary and photojournalism', '#c9953f'],
  ['landscape', 'Landscape', '#5f9e7a'], ['portrait', 'Portrait', '#8b90d6'],
];
// [name, known for, what to try, genre, born, died, signature work, year, Commons file (public domain only), reading page]
export const MASTERS = [
  ['Henri Cartier-Bresson', 'Street photography and the "decisive moment".', 'Choose a background first, then wait for someone to complete it.', 'street', '1908-08-22', '2004-08-03', 'Behind the Gare Saint-Lazare', '1932', null, 'Behind_the_Gare_Saint-Lazare'],
  ['Fan Ho', 'Light, shadow and geometry in Hong Kong streets.', 'Find a hard shaft of light and let everything else go dark.', 'street', '1931-10-08', '2016-06-19', 'Approaching Shadow', '1954', null, 'Fan_Ho'],
  ['Saul Leiter', 'Painterly colour, seen through glass, rain and snow.', 'Shoot through a wet or fogged window.', 'street', '1923-12-03', '2013-11-26', 'Early Color (book)', '2006', null, 'Saul_Leiter'],
  ['Dorothea Lange', 'Documentary portraits of the American Depression.', 'Photograph a person with their consent and record their story.', 'documentary', '1895-05-26', '1965-10-11', 'Migrant Mother', '1936', 'Lange-MigrantMother02.jpg', 'Migrant_Mother'],
  ['Ansel Adams', 'Black and white landscapes and the Zone System.', 'Plan which tones should be pure black and pure white.', 'landscape', '1902-02-20', '1984-04-22', 'The Tetons and the Snake River', '1942', 'Adams The Tetons and the Snake River.jpg', 'Ansel_Adams'],
  ['Gordon Parks', 'Photojournalism on race, poverty and daily life.', 'Spend a whole day on one subject close to home.', 'documentary', '1912-11-30', '2006-03-07', 'American Gothic', '1942', 'Gordon Parks - American Gothic.jpg', 'Gordon_Parks'],
  ['Vivian Maier', 'Street scenes and self-portraits, recognised late in life and after.', 'Make a self-portrait using only a reflection or shadow.', 'street', '1926-02-01', '2009-04-21', 'Her self-portraits in reflections', '', null, 'Vivian_Maier'],
  ['Julia Margaret Cameron', 'Close, soft-focus portraits in the 1860s and 1870s.', 'Fill the frame with one face in one light.', 'portrait', '1815-06-11', '1879-01-26', 'The Mountain Nymph, Sweet Liberty', '1866', 'The Mountain Nymph Sweet Liberty, by Julia Margaret Cameron.jpg', 'Julia_Margaret_Cameron'],
  ['Sebastião Salgado', 'Long-form black and white work on labour and the natural world.', 'Return to one theme for a month and edit hard.', 'documentary', '1944-02-08', '2025-05-23', 'The Serra Pelada gold mine pictures', '1986–1989', null, 'Sebasti%C3%A3o_Salgado'],
];
// Mixed order for the page, so the genres sit side by side.
export const MIXED = ['Dorothea Lange', 'Henri Cartier-Bresson', 'Ansel Adams', 'Julia Margaret Cameron', 'Fan Ho', 'Gordon Parks', 'Saul Leiter', 'Sebastião Salgado', 'Vivian Maier'];
// Where their work is still protected: a free picture by someone else showing the same idea, and where to see the real work.
// [Commons file, author, licence, page showing the photographer's own work]
export const EXAMPLES = {
  'Henri Cartier-Bresson': ['Coventry Street London England Black And White Street Photography (183711205).jpeg', 'Giuseppe Milo', 'CC BY 3.0', 'https://www.henricartierbresson.org/en/fondation/'],
  'Fan Ho': ['Arequipa Center (118481161).jpeg', 'Daniel Acosta', 'CC BY 3.0', 'https://fanho-forgetmenot.com/'],
  'Saul Leiter': ['Houses and cars seen through a rain-streaked car window.jpg', 'Wuzur', 'CC BY-SA 3.0', 'https://saulleiterfoundation.org/'],
  'Vivian Maier': ['Shadow self-portrait.JPG', 'Small-town zero', 'public domain', 'https://www.vivianmaier.com/'],
  'Sebastião Salgado': ['StateLibQld 2 118804 Men packing sugar at the Moreton Central Sugar Mill, Nambour, 1938.jpg', 'State Library of Queensland', 'public domain', 'https://printsales.thephotographersgallery.org.uk/artists/28-sebastiao-salgado/'],
};
/** Whole years between two ISO dates. */
export const ageAt = (born, died) => Number(died.slice(0, 4)) - Number(born.slice(0, 4)) - (died.slice(5) < born.slice(5) ? 1 : 0);
export const EDITING = [ // the order of a basic Lightroom edit
  ['Crop and straighten', 'Settle the frame first so you judge tone on what will remain.'],
  ['White balance', 'Use the eyedropper on something neutral, then adjust to taste.'],
  ['Exposure', 'Set overall brightness before touching anything finer.'],
  ['Highlights and shadows', 'Pull highlights back and lift shadows gently. Too much looks flat.'],
  ['Whites and blacks', 'Set the brightest and darkest points to give the picture depth.'],
  ['Tone curve', 'A slight S shape adds contrast with control.'],
  ['Colour mixer', 'Adjust one colour at a time and watch skin tones.'],
  ['Texture and clarity', 'Small amounts. Heavy clarity is unkind to faces.'],
  ['Sharpening and noise', 'Judge at 100% zoom.'],
  ['Export', 'Keep the original. Export a copy sized for where it will be seen, and check location data.'],
];
export const CHECKLIST = ['Lens is clean', 'Battery charged and spare packed', 'Card has space', 'File format chosen (raw or JPEG)', 'ISO reset from last time', 'White balance reset', 'Focus mode right for the subject', 'Permission sorted if people or private places are involved'];
export const masterOfDay = (now = new Date()) => MASTERS[Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000) % MASTERS.length];
