// Course content. Exercise types: info (teaching card), mc, tf, match, order, sim, tap, pick.
const info = (title, text) => ({ t: 'info', title, text });
const mc = (q, a, wrong, why) => ({ t: 'mc', q, a, wrong, why });
const tf = (q, a, why) => ({ t: 'tf', q, a, why });
const match = (q, pairs) => ({ t: 'match', q, pairs });
const order = (q, items, why) => ({ t: 'order', q, items, why });
const sim = (q, goal, why, start) => ({ t: 'sim', q, goal, why, start });
const tap = (q, why) => ({ t: 'tap', q, why });
const pick = (q, a, wrong, why) => ({ t: 'pick', q, a, wrong, why });
const L = (id, title, ex) => ({ id, title, ex });

export const UNITS = [
{ id: 'u1', title: 'First shots', blurb: 'Cameras, holding steady, focus and files', colour: '#e4572e', lessons: [
  L('u1l1', 'Meet your camera', [
    info('A camera collects light', 'The lens bends light into an image. The sensor records it. The shutter controls how long the sensor sees it. Phones and big cameras all do this.'),
    mc('Which part records the image in a digital camera?', 'The sensor', ['The lens', 'The shutter button', 'The viewfinder'], 'The lens forms the image; the sensor records it.'),
    info('Main camera types', 'Phone: always with you. Compact: small, fixed lens. DSLR: mirror and optical viewfinder, swappable lenses. Mirrorless: no mirror, electronic preview, swappable lenses.'),
    match('Match the camera to its feature', [['DSLR', 'Mirror and optical viewfinder'], ['Mirrorless', 'Swappable lenses, no mirror'], ['Compact', 'Small with a fixed lens'], ['Phone', 'Software does heavy processing']]),
    tf('You need an expensive camera to learn composition.', false, 'Composition is about where you stand and what you include. A phone is enough.'),
    mc('Before an important shoot, what should you check first?', 'Battery charge and card space', ['The brand of the strap', 'The colour of the lens cap', 'The serial number'], 'The two most common ways a shoot ends early.'),
  ]),
  L('u1l2', 'Hold it steady', [
    info('Camera shake', 'If the camera moves while the shutter is open, the whole picture smears. Tuck your elbows in, support the lens from below and squeeze the button gently.'),
    mc('Where should your left hand go on a camera with a big lens?', 'Under the lens, supporting it', ['On top of the lens', 'Covering the front', 'In your pocket'], 'Supporting from below takes the weight and steadies the lens.'),
    tf('Jabbing the shutter button can blur a photo.', true, 'A sharp press moves the camera. Squeeze instead.'),
    info('The shutter speed rule of thumb', 'Hand-held, keep the shutter at least as fast as 1 / focal length. At 50 mm use 1/50 s or faster. Stabilisation can let you go slower, but it cannot stop a moving subject.'),
    mc('Hand-holding a 200 mm lens with no stabilisation, which is the safest shutter speed?', '1/250 s', ['1/30 s', '1/60 s', '1/4 s'], 'Aim for at least 1/200 s at 200 mm.'),
    tf('Image stabilisation freezes a running child.', false, 'Stabilisation counters camera movement, not subject movement.'),
    mc('It is dim and you have no tripod. What helps most?', 'Brace against a wall or table', ['Hold the camera at arm\'s length', 'Zoom all the way in', 'Press the button harder'], 'Any solid support reduces shake.'),
  ]),
  L('u1l3', 'Focus and files', [
    info('Choose the focus point', 'The camera does not know what matters to you. Tap the screen or move the focus point. For people and animals, focus on the nearest eye.'),
    mc('In a portrait taken at an angle, what should be sharpest?', 'The nearer eye', ['The far ear', 'The tip of the nose', 'The background'], 'Viewers look at eyes first.'),
    match('Match the autofocus mode', [['Single (AF-S / One-Shot)', 'Still subjects'], ['Continuous (AF-C / AI Servo)', 'Moving subjects'], ['Manual', 'You turn the focus ring']]),
    info('RAW and JPEG', 'JPEG is processed and compressed in the camera: small and ready to share. RAW keeps much more sensor data: bigger files, more room to fix exposure and white balance later.'),
    mc('Which format gives the most room to recover highlights and shadows?', 'RAW', ['JPEG', 'GIF', 'A screenshot'], 'RAW holds more tonal data.'),
    tf('A RAW file usually needs processing before it looks finished.', true, 'It is raw material, not the final print.'),
    tf('Sharpening in an editor can fully rescue a badly missed focus.', false, 'Sharpening boosts edge contrast; it cannot recreate detail that was never recorded.'),
  ]),
]},
{ id: 'u2', title: 'Exposure', blurb: 'Aperture, shutter, ISO and metering', colour: '#d98c00', lessons: [
  L('u2l1', 'Aperture', [
    info('The size of the hole', 'Aperture is the opening in the lens, written as an f-number. A SMALL number (f/1.8) is a WIDE opening: more light and a blurrier background. A big number (f/16) is the opposite.'),
    mc('Which lets in the most light?', 'f/1.8', ['f/4', 'f/8', 'f/16'], 'Smaller f-number, wider opening.'),
    mc('For a landscape sharp from front to back, which is the better choice?', 'f/8', ['f/1.4', 'f/2', 'f/1.8'], 'A narrower aperture gives more depth of field.'),
    order('Order from widest opening to narrowest', ['f/2', 'f/2.8', 'f/4', 'f/5.6', 'f/8'], 'Each of these steps halves the light.'),
    info('Stops', 'One stop means double or half the light. f/2.8 to f/4 is one stop less light.'),
    sim('Blur the background, and keep the brightness correct.', 'blurbg', 'A wide aperture lets in more light, so a faster shutter or lower ISO has to balance it.'),
    tf('Very small apertures such as f/22 can soften the whole image.', true, 'This is diffraction.'),
  ]),
  L('u2l2', 'Shutter speed', [
    info('How long the sensor sees', 'Fast shutter (1/1000 s) freezes movement. Slow shutter (1/4 s) records movement as blur. Halving the time halves the light.'),
    mc('To freeze a footballer mid-kick, choose:', '1/1000 s', ['1/15 s', '1 s', '1/4 s'], 'Fast movement needs a short exposure.'),
    mc('For silky water in a stream, with a tripod, choose:', '1/2 s', ['1/1000 s', '1/4000 s', '1/500 s'], 'A long exposure lets the water blur.'),
    sim('Freeze the cyclist, with correct brightness.', 'freeze', 'A short shutter loses light, so open the aperture or raise ISO to compensate.'),
    sim('Show the cyclist\'s motion as blur, with correct brightness.', 'motion', 'A long shutter gains light, so close the aperture or lower ISO.'),
    tf('Going from 1/250 s to 1/500 s halves the light.', true, 'Half the time, half the light.'),
  ]),
  L('u2l3', 'ISO and the triangle', [
    info('ISO', 'ISO sets how much the signal is amplified. Higher ISO gives a brighter picture from less light, but with more noise and less dynamic range. Use the lowest ISO that allows the shutter and aperture you need.'),
    mc('Which ISO normally gives the cleanest image?', 'ISO 100', ['ISO 800', 'ISO 3200', 'ISO 12800'], 'Less amplification, less visible noise.'),
    match('What does each control change besides brightness?', [['Aperture', 'Depth of field'], ['Shutter speed', 'Motion blur'], ['ISO', 'Noise']]),
    mc('You are at 1/250 s, f/4, ISO 400. You change to 1/500 s. Which keeps the same brightness?', 'ISO 800', ['ISO 200', 'ISO 100', 'f/5.6'], 'You lost one stop of light, so add one back.'),
    sim('Get a correct exposure with the least noise (ISO 200 or lower).', 'clean', 'Give the sensor light with aperture and shutter first.'),
    tf('A slightly noisy sharp photo is often better than a clean blurry one.', true, 'Noise can be reduced; motion blur is very hard to undo.'),
  ]),
  L('u2l4', 'Metering and modes', [
    info('The meter guesses', 'The camera meters towards a middle grey. Bright snow can come out dull, and a black stage can come out washed out. Exposure compensation (+/-) corrects it.'),
    mc('A snow scene looks grey. What do you do?', 'Add exposure compensation (+1 to +2)', ['Use -2 compensation', 'Raise the f-number', 'Use a faster shutter'], 'Tell the camera the scene really is bright.'),
    match('Match the shooting mode', [['A / Av', 'You choose aperture'], ['S / Tv', 'You choose shutter speed'], ['M', 'You set both'], ['P', 'Camera picks both']]),
    match('Match the metering mode', [['Evaluative / matrix', 'Reads the whole frame'], ['Centre-weighted', 'Favours the middle'], ['Spot', 'Reads one small area']]),
    mc('A performer under a spotlight on a dark stage. Which metering helps?', 'Spot, on the face', ['Whole frame', 'No metering', 'Meter the curtain'], 'Otherwise the dark background fools the meter into overexposing.'),
    tf('A histogram piled hard against the right edge suggests clipped highlights.', true, 'Pure white holds no detail.'),
  ]),
]},
{ id: 'u3', title: 'Composition', blurb: 'Arrange the frame so the eye knows where to go', colour: '#2a9d8f', lessons: [
  L('u3l1', 'Placing the subject', [
    info('Rule of thirds', 'Imagine two lines across and two down. Putting the subject near where they cross often feels balanced. It is a starting point, not a law.'),
    tap('Tap a strong place for the subject by the rule of thirds.', 'Any of the four crossing points works.'),
    pick('Which frame uses the rule of thirds?', 'thirds', ['centre', 'edge'], 'The subject sits on a crossing point.'),
    info('Space to look into', 'Leave room in the direction a subject faces or moves.'),
    pick('A runner heads to the right. Which frame gives them room?', 'room', ['noroom'], 'The space is ahead of the runner.'),
    tf('A centred subject is always a mistake.', false, 'Centring suits symmetry and bold, simple subjects.'),
    mc('Before pressing the shutter, what should you scan?', 'The edges of the frame', ['The battery icon only', 'The lens cap', 'Your phone messages'], 'Distractions creep in at the edges.'),
  ]),
  L('u3l2', 'Lines, frames and space', [
    info('Leading lines', 'Roads, fences, shadows and rails can guide the eye into the picture and towards the subject.'),
    pick('Which frame uses leading lines?', 'lines', ['centre', 'edge'], 'The lines converge and pull your eye in.'),
    pick('Which uses a frame within a frame?', 'frame', ['thirds', 'centre'], 'The doorway surrounds the subject.'),
    pick('Which uses negative space?', 'space', ['busy'], 'A calm empty area lets the small subject breathe.'),
    match('Match the technique to the example', [['Leading lines', 'A pier running into the sea'], ['Frame within a frame', 'A face seen through a window'], ['Symmetry', 'A building mirrored in still water'], ['Negative space', 'One bird in a plain sky']]),
    tf('Taking a step to the side can remove a pole "growing" out of a head.', true, 'Moving your feet changes how things overlap.'),
  ]),
  L('u3l3', 'Balance, depth and viewpoint', [
    info('Depth', 'A foreground, a middle and a background make a flat picture feel deep.'),
    mc('Which adds depth to a landscape?', 'A rock or plant in the foreground', ['Cropping out the ground', 'Turning on flash', 'Using a smaller file'], 'Near things give a sense of distance.'),
    info('Viewpoint', 'Crouch, climb or move round. For children and pets, shooting from their eye level usually feels more personal.'),
    tf('Photographing from a low angle can make a subject look taller.', true, 'Looking up exaggerates height.'),
    mc('Groups of how many often look more natural?', 'Three', ['Two', 'Four', 'Six'], 'The rule of odds, a guideline.'),
    mc('Your picture has no clear subject. Best first fix?', 'Move closer and simplify', ['Add a filter', 'Raise ISO', 'Save as a bigger file'], 'Decide what the photo is about, then remove the rest.'),
  ]),
]},
{ id: 'u4', title: 'Light and colour', blurb: 'Direction, quality and white balance', colour: '#3a6ea5', lessons: [
  L('u4l1', 'Quality of light', [
    info('Hard and soft', 'A small source (bare sun, bare flash) gives hard shadows. A large source relative to the subject (cloudy sky, big window) gives soft light.'),
    mc('Which gives the softest light for a portrait?', 'An overcast sky', ['Midday sun', 'A bare flash far away', 'A single torch'], 'The whole sky becomes the light source.'),
    tf('Moving a window-lit subject closer to the window makes the light relatively softer.', true, 'The window looks larger from the subject.'),
    mc('Golden hour is:', 'Shortly after sunrise and before sunset', ['At noon', 'At midnight', 'Any cloudy hour'], 'A low sun gives warm, angled light.'),
    match('Match the light direction', [['Front light', 'Flat, few shadows'], ['Side light', 'Shows texture'], ['Back light', 'Rim glow or silhouette'], ['Top light', 'Shadows under the eyes']]),
    mc('To make a silhouette, expose for:', 'The bright background', ['The dark subject', 'The ground', 'Nothing, use flash'], 'The subject then records as a dark shape.'),
  ]),
  L('u4l2', 'White balance', [
    info('Colour of light', 'Light has a colour temperature in kelvin. A household tungsten bulb is warm (around 3000 K), daylight is around 5500 K, open shade is bluer (7000 K or more). White balance cancels the tint so white looks white.'),
    order('Order from warmest-looking light to coolest', ['Candle flame', 'Tungsten bulb', 'Midday sun', 'Open shade'], 'Lower kelvin looks more orange.'),
    sim('The room is lit by warm bulbs. Set white balance so the white card looks neutral.', 'wb', 'Set the camera to match the light, around 3200 K here.'),
    tf('Setting a higher kelvin value on the camera makes the picture look warmer.', true, 'The camera assumes bluer light and adds warmth to compensate.'),
    tf('With RAW files, white balance can be changed later with little loss.', true, 'It is applied during processing.'),
    mc('At a sunset, auto white balance may:', 'Remove some of the warm colour you wanted', ['Add noise', 'Change the aperture', 'Blur the photo'], 'Try the Daylight preset to keep the warmth.'),
  ]),
  L('u4l3', 'Colour', [
    info('The colour wheel', 'Opposite colours (blue and orange) contrast strongly. Neighbouring colours (green and teal) feel calm.'),
    mc('Which pair is complementary?', 'Blue and orange', ['Blue and teal', 'Red and orange', 'Green and lime'], 'They sit opposite each other.'),
    match('Match the look', [['Neighbouring colours', 'Calm'], ['Opposite colours', 'Punchy'], ['Black and white', 'Shape and tone carry it']]),
    tf('A small bright colour in a muted scene tends to draw the eye.', true, 'Contrast attracts attention.'),
    tf('Black and white can rescue a distracting colour clash.', true, 'Removing colour removes the clash, though tonal clutter remains.'),
  ]),
]},
{ id: 'u5', title: 'Lenses and pro gear', blurb: 'Focal length, depth of field, sensors and kit', colour: '#7b4ea3', lessons: [
  L('u5l1', 'Focal length', [
    info('Angle of view', 'Short focal length (24 mm) sees wide. Long (200 mm) sees a narrow slice and magnifies it. Numbers here are full-frame equivalents.'),
    match('Match the lens to a common use', [['16-24 mm', 'Interiors and wide scenery'], ['35-50 mm', 'Everyday and street'], ['85-135 mm', 'Portraits'], ['300 mm and up', 'Wildlife and distant sport']]),
    mc('Why do very close wide-angle portraits look odd?', 'Close distance exaggerates nearer features', ['The sensor overheats', 'The ISO is wrong', 'The file is too small'], 'Perspective comes from your distance to the subject.'),
    tf('A "prime" lens has one fixed focal length.', true, 'Zooms cover a range.'),
    mc('A common advantage of a prime lens is:', 'A wider maximum aperture for the price', ['It zooms further', 'It needs no focusing', 'It has no glass'], 'Simpler designs can be brighter.'),
  ]),
  L('u5l2', 'Depth of field', [
    info('What is sharp', 'Depth of field gets shallower with a wider aperture, a closer subject, or a longer focal length (from the same spot).'),
    mc('Which gives the blurriest background?', '85 mm at f/1.8, subject close', ['24 mm at f/8, subject far', '35 mm at f/11', '24 mm at f/16'], 'Long, wide open and close all help.'),
    tf('Moving the subject further from the background increases background blur.', true, 'The background is further from the focus plane.'),
    mc('A group in two rows. One face row is soft. Try:', 'A narrower aperture such as f/5.6', ['f/1.4', 'A longer lens at f/1.8', 'Lower the file quality'], 'More depth of field covers both rows.'),
    sim('Make the background sharp, with correct brightness (f/8 or narrower).', 'deep', 'A narrow aperture needs a longer shutter or higher ISO.'),
  ]),
  L('u5l3', 'Sensors and kit', [
    info('Sensor sizes', 'Full frame is about 36 x 24 mm. APS-C is smaller (crop factor about 1.5, or 1.6 on Canon). Micro Four Thirds has a crop factor of 2.'),
    mc('A 50 mm lens on a 1.5x crop camera frames like about:', '75 mm', ['33 mm', '50 mm', '100 mm'], '50 x 1.5 = 75.'),
    order('Order sensors from largest to smallest', ['Full frame', 'APS-C', 'Micro Four Thirds', 'Typical phone'], 'Bigger sensors generally gather more total light.'),
    match('Match the accessory', [['Tripod', 'Long exposures'], ['Polarising filter', 'Cuts glare on water'], ['ND filter', 'Allows slow shutter in bright light'], ['Reflector', 'Fills shadows']]),
    tf('More megapixels always means a better photo.', false, 'Light, focus, timing and composition matter far more.'),
    mc('What should you use to remove dust from a sensor first?', 'A hand blower, following the camera manual', ['Your shirt', 'Compressed air from a can', 'A wet tissue'], 'Cans can spray residue; cloth can scratch.'),
  ]),
]},
{ id: 'u6', title: 'Genres', blurb: 'Portrait, street, sport, landscape and macro', colour: '#b23a68', lessons: [
  L('u6l1', 'Portraits and events', [
    info('People first', 'Talk to your subject, give simple directions and keep shooting through the relaxed moments between poses.'),
    mc('A good starting aperture for a single-person portrait:', 'f/2 to f/2.8', ['f/16', 'f/22', 'f/32'], 'It softens the background while keeping the face mostly sharp.'),
    mc('Harsh midday sun on a face. Best option?', 'Move into open shade', ['Face them straight into the sun', 'Use f/22', 'Zoom out'], 'Shade softens the light.'),
    mc('At a school performance where flash is not allowed:', 'Wide aperture, higher ISO, fast enough shutter', ['Use flash anyway', 'ISO 100 at 1 s', 'f/16 hand-held'], 'Accept some noise to keep people sharp.'),
    tf('For events, a shot list of must-have moments is useful.', true, 'Some moments happen only once.'),
  ]),
  L('u6l2', 'Street and sport', [
    info('Anticipate', 'Find the background first, then wait for the moment to walk into it.'),
    mc('A reliable starting shutter for sport:', '1/1000 s', ['1/30 s', '1/8 s', '1 s'], 'Adjust for how fast the action is.'),
    mc('Panning means:', 'Following the subject while using a slower shutter', ['Shooting from a pan', 'Cropping to a panorama', 'Using only flash'], 'The subject stays fairly sharp while the background streaks.'),
    mc('Which mode suits a moving player?', 'Continuous autofocus with burst', ['Manual focus on the crowd', 'Single focus once, then wait', 'Self-timer'], 'The camera keeps updating focus.'),
    tf('In street photography, someone asking you to delete their photo deserves a respectful response.', true, 'Courtesy protects people and your reputation.'),
  ]),
  L('u6l3', 'Landscape and macro', [
    info('Landscape and macro', 'Landscape: low ISO, f/8 to f/11, level horizon, tripod in low light. Macro: depth of field is tiny, so focus carefully and keep still.'),
    mc('Typical landscape starting point:', 'f/8, ISO 100', ['f/1.4, ISO 6400', 'f/22, ISO 12800', 'f/2, 1/4000 s'], 'Sharp and clean.'),
    tf('A horizon on the lower third gives the sky more importance.', true, 'More of the frame goes to the sky.'),
    mc('In close-up photography, depth of field is:', 'Very shallow', ['Very deep', 'The same as for landscapes', 'Infinite'], 'Focusing close narrows it greatly.'),
    mc('Wind keeps moving the flower. Try:', 'A faster shutter and a burst', ['A 2 s exposure', 'Closing your eyes', 'f/32 and 1/4 s'], 'Take several and keep the sharp one.'),
  ]),
]},
{ id: 'u7', title: 'Advanced craft', blurb: 'Flash, editing, workflow, ethics and portfolio', colour: '#2f4858', lessons: [
  L('u7l1', 'Flash and studio', [
    info('Flash basics', 'Bouncing flash off a pale ceiling or wall makes a larger, softer source. Light from a small source falls off with distance: twice as far gives about a quarter of the light.'),
    mc('Twice the distance from a bare flash gives about:', 'A quarter of the light', ['Half the light', 'The same light', 'Double the light'], 'The inverse-square law.'),
    match('Match the studio light', [['Key light', 'Main shape'], ['Fill light', 'Lifts shadows'], ['Back / rim light', 'Separates from background']]),
    mc('Dark band across a flash photo at 1/1000 s usually means:', 'Shutter faster than the flash sync speed', ['A broken sensor', 'ISO too low', 'Wrong white balance'], 'Many cameras sync up to about 1/200 or 1/250 s.'),
    tf('A softbox makes the light source larger.', true, 'That softens shadows.'),
  ]),
  L('u7l2', 'Editing and workflow', [
    info('A simple order', 'Cull first. Then crop and straighten, set white balance and exposure, adjust contrast and colour, and sharpen for the final size last.'),
    order('Put the workflow in order', ['Back up', 'Cull', 'Edit', 'Export'], 'Protect the files before you touch them.'),
    mc('The 3-2-1 backup rule:', '3 copies, 2 kinds of storage, 1 off-site', ['3 cameras, 2 lenses, 1 card', '3 edits, 2 exports, 1 print', '3 days, 2 hours, 1 drive'], 'One accident should not take every copy.'),
    mc('Non-destructive editing means:', 'The original file stays unchanged', ['You cannot undo', 'Files are deleted after export', 'Only cropping is allowed'], 'You can always start again.'),
    tf('Pushing saturation and sharpening to the maximum makes photos look professional.', false, 'Restraint usually looks better.'),
  ]),
  L('u7l3', 'Ethics, consent and portfolio', [
    info('Respect', 'Ask before photographing people where you can, especially children (ask a parent or guardian). Follow venue rules. Check the law and your school or client policy before publishing.'),
    mc('You want to post a close portrait of a stranger\'s child. First:', 'Get a parent or guardian\'s permission', ['Post it, then ask', 'Add a filter', 'Crop it square'], 'Children need extra care.'),
    tf('Adding or removing things in a news photo is acceptable if it looks nicer.', false, 'It misleads viewers.'),
    tf('The person who takes a photo may not be free to use it commercially without permission from people in it.', true, 'Commercial use often needs a model release; check the rules that apply.'),
    mc('A strong portfolio is:', 'A small, consistent set of your best work', ['Every photo you ever took', 'Ten versions of one shot', 'Other people\'s photos'], 'Edit hard. The weakest picture lowers the whole set.'),
  ]),
]},
];

// ---------------------------------------------------------------- photo assignments
// checks: {k, req}. req checks block a pass only when they clearly fail; missing camera data never fails.
const c = (k, req = true) => ({ k, req });
const slot = (label, checks = []) => ({ label, checks });
export const ASSIGNMENTS = {
  u1: { title: 'One sharp, still subject', brief: 'Photograph a still object. Hold steady and focus on it.', slots: [slot('Your photo', [c('sharp'), c('exposure', false)])], self: ['The sharpest part is the part I care about', 'I chose the focus point myself'] },
  u2: { title: 'Freeze it, then blur it', brief: 'Take the same moving thing twice: frozen, then blurred on purpose. A fan, a tap or a friend waving works.', slots: [slot('Frozen', [c('fast'), c('exposure', false)]), slot('Motion blur', [c('slow'), c('exposure', false)])], self: ['The movement is frozen in the first photo', 'The movement is clearly blurred in the second', 'I took both myself for this assignment'] },
  u3: { title: 'One subject, three compositions', brief: 'Photograph one subject three ways.', slots: [slot('Rule of thirds', [c('thirds', false), c('level', false)]), slot('Leading lines', [c('lines', false), c('level', false)]), slot('Negative space', [c('space', false)])], self: ['Each photo uses the named technique', 'I checked the frame edges for distractions', 'The three photos look clearly different'] },
  u4: { title: 'Two kinds of light', brief: 'The same subject in two different kinds of light, for example window side light and open shade.', slots: [slot('Light A', [c('exposure', false), c('cast', false)]), slot('Light B', [c('exposure', false), c('cast', false)])], self: ['The light differs clearly between the two', 'I can say where the light comes from in each', 'Colours look the way I intended'] },
  u5: { title: 'Wide and long', brief: 'Keep your subject about the same size in the frame. Shoot once wide and close, once zoomed in and further back.', slots: [slot('Wide', [c('wide'), c('sharp', false)]), slot('Long', [c('long'), c('sharp', false)])], self: ['The subject is about the same size in both', 'I can describe how the background changed'] },
  u6: { title: 'A five-photo set', brief: 'Choose one genre and make a set of five that belong together.', slots: [1, 2, 3, 4, 5].map((n) => slot(`Photo ${n}`, [c('sharp', false), c('exposure', false)])), self: ['All five are one genre', 'Recognisable people agreed to be photographed', 'No two are near-duplicates'] },
  u7: { title: 'Your portfolio', brief: 'Pick your ten strongest photos, edited consistently.', slots: [...Array(10)].map((_, n) => slot(`Photo ${n + 1}`, [c('sharp', false), c('exposure', false)])), self: ['These are all my own photos', 'I have permission to show the people in them', 'I removed my weakest candidates'] },
};
export const LESSON_LIST = UNITS.flatMap((u) => u.lessons.map((l) => ({ ...l, unit: u })));
