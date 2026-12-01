// Things to go and shoot. needs: equipment keys from the engine; level: 0 beginner to 3 professional.
const M = (id, name, skill, text, steps, extra = {}) => ({ id, name, skill, text, steps, ...extra });
export const MISSIONS = [
  M('light-hunter', 'Light hunter', 'light', 'Find three kinds of light within walking distance.', ['One hard light with sharp shadows', 'One soft light', 'One light from behind the subject']),
  M('one-lens', 'One lens only', 'lenses', 'A whole outing at one focal length. Do not zoom.', ['Pick a focal length and tape the zoom', 'Make five different pictures', 'Move your feet for each']),
  M('no-crop', 'No cropping allowed', 'composition', 'Get the frame right in camera.', ['Check all four edges before pressing', 'Take ten frames', 'Keep one with nothing to trim']),
  M('reflection', 'Reflection hunter', 'composition', 'Water, glass, metal, mirrors.', ['A reflection as the main subject', 'A reflection that frames the subject', 'One that confuses up and down']),
  M('freeze', 'Freeze the moment', 'motion', 'Stop something that moves fast.', ['1/1000 s or faster', 'Pre-focus or track', 'Catch the peak of the action'], { genre: 'sport' }),
  M('shadow', 'Shadow stories', 'light', 'Let the shadow tell it.', ['Low sun or a single lamp', 'Expose for the bright areas', 'Include the thing or hide it, deliberately']),
  M('minimal', 'Minimalist', 'composition', 'One subject, lots of space.', ['Find a plain background', 'Place the subject off centre', 'Remove one more thing']),
  M('three-views', 'Three perspectives', 'composition', 'One subject: from below, level and above.', ['Low', 'Eye level', 'High']),
  M('straight-colour', 'Colour without editing', 'colour', 'Make colour work straight out of camera.', ['Set white balance by hand', 'Find two opposing colours', 'No filters, no edits']),
  M('ten-metre', 'The 10-metre challenge', 'story', 'Ten photographs without moving more than ten metres.', ['Pick an unremarkable spot', 'Wide, close and detail', 'Find one you did not see at first']),
  M('portrait-window', 'Window portrait', 'light', 'Ask someone you know to sit by a window.', ['Turn them towards and away from it', 'Focus on the near eye', 'Share the pictures with them'], { genre: 'portrait' }),
  M('street-layers', 'Street layers', 'composition', 'Foreground, middle and background all earning their place.', ['Find a stage', 'Wait for people to fill it', 'Respect anyone who objects'], { genre: 'street', level: 1 }),
  M('wide-depth', 'Near and far', 'depth', 'A close foreground and a sharp horizon.', ['Get within a metre of something', 'Stop down to f/11', 'Focus about a third in'], { genre: 'landscape', needs: ['wide'] }),
  M('compress', 'Stack the distance', 'lenses', 'Use a long lens to pile layers together.', ['Stand far back', 'Frame two distant layers', 'Keep the shutter fast'], { genre: 'wildlife', needs: ['tele'], level: 1 }),
  M('pan', 'Panning drill', 'motion', 'Sharp rider, streaked road.', ['1/60 s', 'Follow before and after pressing', 'Twenty attempts'], { genre: 'sport', needs: ['manual'], level: 1 }),
  M('tiny', 'Tiny worlds', 'depth', 'Fill the frame with something smaller than your thumb.', ['Brace yourself', 'Focus by rocking slightly', 'Try side light'], { genre: 'macro', needs: ['macro'] }),
  M('close-phone', 'Close detail', 'focus', 'The closest sharp picture your kit can manage.', ['Find the minimum focus distance', 'Tap or point on the detail', 'Use soft light'], { genre: 'macro' }),
  M('blue-hour', 'Blue hour build', 'exposure', 'A building just after sunset.', ['Plan the time first', 'Tripod, low ISO', 'Bracket two stops either way'], { genre: 'architecture', needs: ['tripod'], level: 1 }),
  M('night-hand', 'Night by hand', 'exposure', 'Handheld pictures after dark.', ['Find lit places', 'Open the aperture and raise ISO', 'Brace against a wall'], { genre: 'night' }),
  M('bounce', 'Bounce the flash', 'light', 'Make flash look like a window.', ['Point at a wall beside you', 'Compare with direct flash', 'Adjust flash compensation'], { genre: 'events', needs: ['flash'], level: 1 }),
  M('fill', 'Reflector fill', 'light', 'Open shadows without a flash.', ['Backlight the subject', 'Bounce light into the face', 'Compare with and without'], { genre: 'portrait', needs: ['reflector'], level: 1 }),
  M('plate', 'Table light', 'colour', 'Photograph a meal by a window.', ['Side or back light', 'A card to open shadows', 'Shoot above and at 45°'], { genre: 'food' }),
  M('series', 'Five-frame story', 'story', 'Tell how something is made.', ['A wide establishing frame', 'Hands at work and a detail', 'A closing frame'], { level: 1 }),
  M('brief', 'The client brief', 'story', 'Write a brief, then deliver five matched images in one hour.', ['Write the brief first', 'Keep light and colour consistent', 'Deliver exactly five'], { level: 3 }),
];
export const PROJECTS = [
  { id: '365', name: '365 days', text: 'One photograph every day for a year.', count: 365, unit: 'Day' },
  { id: 'portrait7', name: 'Seven days of portraits', text: 'A different approach each day.', steps: ['Window light', 'Outdoor shade', 'Environmental: show their world', 'Hands only', 'Silhouette', 'Candid moment', 'A self-portrait'] },
  { id: 'object20', name: 'One object, twenty photographs', text: 'Exhaust an ordinary thing.', count: 20, unit: 'Frame' },
  { id: 'colourhunt', name: 'Colour hunt', text: 'Seven colours, one set each.', steps: ['Red', 'Orange', 'Yellow', 'Green', 'Blue', 'Violet', 'White'] },
  { id: 'human', name: 'Human stories', text: 'A short documentary, with consent.', steps: ['Ask and explain', 'Establishing frame', 'Portrait', 'At work', 'Detail', 'Relationship', 'Closing frame', 'Show them the set'] },
  { id: 'architecture', name: 'Architecture from odd angles', text: 'One district.', steps: ['Straight on', 'From below', 'Reflection', 'Detail', 'Layered', 'At night'] },
  { id: 'night', name: 'Night expedition', text: 'Learn low light.', steps: ['Blue hour', 'Light trails', 'Neon portrait', 'Long exposure water', 'Handheld high ISO'] },
  { id: 'samespot', name: 'The same location', text: 'One place, many conditions.', steps: ['Dawn', 'Midday', 'Golden hour', 'Night', 'Rain', 'Crowded', 'Empty'] },
  { id: 'portfolio', name: 'Portfolio from scratch', text: 'Ten pictures that belong together.', steps: ['Write what it is about', 'Shoot', 'First edit to 40', 'Cut to 15', 'Cut to 10', 'Sequence', 'Caption', 'Show one person and listen'] },
  { id: 'hundred', name: 'One hundred photographs', text: 'Build a collection of 100 pictures around one theme.', count: 100, unit: 'Photograph' },
  { id: 'book', name: 'Your first photo book', text: 'From pictures to pages.', steps: ['Choose a theme', 'Select 24', 'Pair facing pages', 'Pick a cover', 'Write a short introduction', 'Export from Portfolio and print to PDF', 'Proof it', 'Order or bind one copy'] },
];
export const ROULETTE = {
  Subject: ['a pair of shoes', 'a stranger’s hands (with permission)', 'a staircase', 'a bicycle', 'a market stall', 'a tree', 'your breakfast', 'a bus stop', 'a pet', 'a doorway'],
  Light: ['hard midday sun', 'window light', 'a single lamp', 'backlight', 'overcast', 'neon signs', 'golden hour'],
  Mood: ['calm', 'restless', 'nostalgic', 'playful', 'lonely', 'triumphant', 'mysterious'],
  Constraint: ['one focal length', 'black and white only', 'from knee height', 'no cropping', 'five frames in total', 'one colour dominates', 'no faces', 'through something', 'no editing'],
  Genre: ['portrait', 'street', 'still life', 'documentary', 'abstract', 'architecture'],
};
export const spin = (random = Math.random) => Object.fromEntries(Object.entries(ROULETTE).map(([k, v]) => [k, v[Math.floor(random() * v.length)]]));
