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
export const MASTERS = [ // [name, known for, what to try]
  ['Henri Cartier-Bresson', 'Street photography and the "decisive moment".', 'Choose a background first, then wait for someone to complete it.'],
  ['Fan Ho', 'Light, shadow and geometry in Hong Kong streets.', 'Find a hard shaft of light and let everything else go dark.'],
  ['Saul Leiter', 'Painterly colour, seen through glass, rain and snow.', 'Shoot through a wet or fogged window.'],
  ['Dorothea Lange', 'Documentary portraits of the American Depression.', 'Photograph a person with their consent and record their story.'],
  ['Ansel Adams', 'Black and white landscapes and the Zone System.', 'Plan which tones should be pure black and pure white.'],
  ['Gordon Parks', 'Photojournalism on race, poverty and daily life.', 'Spend a whole day on one subject close to home.'],
  ['Vivian Maier', 'Street scenes and self-portraits, recognised late in life and after.', 'Make a self-portrait using only a reflection or shadow.'],
  ['Julia Margaret Cameron', 'Close, soft-focus portraits in the 1860s and 1870s.', 'Fill the frame with one face in one light.'],
  ['Sebastião Salgado', 'Long-form black and white work on labour and the natural world.', 'Return to one theme for a month and edit hard.'],
];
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
