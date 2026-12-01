// Decision exercises. Each step: [situation, choices], each choice: [text, points 0-2, what happens].
const S = (id, name, blurb, skill, steps) => ({ id, name, blurb, skill, steps });
export const SCENARIOS = [
  S('cricket', 'Cover a cricket match', 'You have one lens and a place on the boundary.', 'motion', [
    ['The bowler runs in under bright sun. Which shutter speed?', [['1/125', 0, 'Arms and ball smear.'], ['1/2000', 2, 'Ball, seam and strain are all frozen.'], ['1/500', 1, 'The body is fairly sharp but the ball streaks.']]],
    ['Which autofocus setting?', [['Single shot, centre point', 0, 'Focus locks where the batter was, not is.'], ['Continuous, tracking the batter', 2, 'Focus follows through the shot.'], ['Manual, set to infinity', 0, 'The pitch is closer than that.']]],
    ['A wicket may fall. Where is your frame?', [['Tight on the stumps and batter', 2, 'You catch bails and expression.'], ['The whole ground', 1, 'Context, but the moment is tiny.'], ['The scoreboard', 0, 'The moment happens elsewhere.']]],
    ['Cloud arrives and it gets darker. What gives first?', [['Raise ISO', 2, 'Some noise, but the action stays frozen.'], ['Slow the shutter to 1/250', 0, 'Blur cannot be repaired.'], ['Close the aperture to f/11', 0, 'Even less light.']]],
    ['The winning run is hit. What now?', [['Turn to the celebration', 2, 'Faces tell the result.'], ['Review your last frames', 0, 'The celebration lasts seconds and you missed it.'], ['Change lenses', 0, 'The moment passes while you fumble.']]],
  ]),
  S('gym', 'Flickering gym', 'Indoor basketball: your shots are blurry and yellow.', 'motion', [
    ['Players are blurred. Which shutter speed?', [['1/1000', 2, 'Hands and ball are frozen.'], ['1/125', 0, 'Movement smears.'], ['1/320', 1, 'Better, but fast hands still blur.']]],
    ['Which aperture?', [['f/8', 0, 'Far too little light at this speed.'], ['f/2.8 or your widest', 2, 'Lets in the most light.'], ['f/5.6', 1, 'Usable only with a very high ISO.']]],
    ['Everything looks yellow. What about white balance?', [['Custom, measured from something white on court', 2, 'Matches these lamps.'], ['Daylight', 0, 'Makes tungsten-like light look more orange.'], ['Auto, and shoot raw', 1, 'Fixable later, but it can drift between frames.']]],
    ['Brightness jumps from frame to frame. What helps?', [['Anti-flicker shooting if the camera has it', 2, 'It times exposures to the brightest part of the cycle.'], ['A silent electronic shutter', 0, 'This often makes banding worse.'], ['Raise ISO further', 0, 'Flicker remains.']]],
    ['Which metering for a bright floor and dark stands?', [['Manual exposure set from a player’s face', 2, 'Stays put while the background changes.'], ['Evaluative or matrix, auto everything', 1, 'Works until the background shifts.'], ['Spot on the ceiling lights', 0, 'Players go black.']]],
  ]),
  S('shoot', 'What would you shoot?', 'Five scenes, five decisions.', 'genres', [
    ['A friend sits by a north-facing window. Where do you stand?', [['So the window lights them from the side', 2, 'Shape in the face and soft shadows.'], ['With the window behind them, metering for the room', 0, 'A bright window and a muddy face.'], ['With flash straight on', 0, 'Flat light, and the window quality is lost.']]],
    ['Neon reflections in puddles after rain. What do you try first?', [['Get low so the reflection fills the frame', 2, 'The reflection becomes the subject.'], ['Shoot from standing height with flash', 0, 'Flash kills the glow.'], ['Wait for the ground to dry', 0, 'The picture evaporates.']]],
    ['A tall building, and the verticals lean inwards. Fix it in camera?', [['Step back and keep the camera level', 2, 'Verticals stay parallel; crop the foreground later.'], ['Tilt up more', 0, 'They lean more.'], ['Use a wider lens from closer', 0, 'Even stronger convergence.']]],
    ['A busy market. A vendor notices you.', [['Smile, ask, and accept the answer', 2, 'Respect, and often a better portrait.'], ['Shoot quickly and walk off', 0, 'Unkind, and it can end badly.'], ['Hide the camera and shoot from the hip', 0, 'Covert photographs of someone who noticed you break trust.']]],
    ['Flat grey sky over a landscape.', [['Frame mostly land and look for texture', 2, 'The sky stops wasting space.'], ['Include as much sky as possible', 0, 'A large blank area.'], ['Go home', 0, 'Soft light suits detail, forests and water.']]],
  ]),
  S('kit', 'Equipment decisions', 'Choose the right tool, then see why.', 'lenses', [
    ['A shy bird 20 m away.', [['300 mm or longer', 2, 'Fills the frame without disturbing it.'], ['24 mm and walk up', 0, 'The bird leaves.'], ['50 mm and crop heavily', 1, 'Possible, with little detail left.']]],
    ['A whole room for an estate listing.', [['A wide lens, camera level', 2, 'Shows the space without strange verticals.'], ['85 mm', 0, 'You cannot fit the room.'], ['Fisheye', 0, 'Walls bend.']]],
    ['A dim school hall, no flash allowed.', [['Fast lens, f/2.8 or wider', 2, 'Keeps shutter speed up.'], ['Kit lens at f/5.6', 1, 'Works at much higher ISO.'], ['Add a polariser', 0, 'It removes light you need.']]],
    ['Silky water at midday.', [['Tripod and neutral density filter', 2, 'Long exposure without overexposing.'], ['Handhold at ISO 100', 0, 'Everything shakes.'], ['Open to f/1.8', 0, 'Brighter, so the shutter must be faster.']]],
  ]),
  S('failure', 'Equipment failure', 'Things break mid-shoot. Keep going.', 'camera', [
    ['Your only card reports an error.', [['Stop writing, swap to the spare, recover later', 2, 'Files are most recoverable if untouched.'], ['Format it and carry on', 0, 'You may destroy what could be saved.'], ['Keep shooting to it', 0, 'More risk to everything on it.']]],
    ['The flash dies during an indoor event.', [['Move people towards window light and raise ISO', 2, 'Clean, natural and fast.'], ['Stop until it is fixed', 0, 'Events do not wait.'], ['Shoot at 1/15 handheld', 0, 'Blurred people.']]],
    ['Autofocus fails on your main lens.', [['Switch to manual and use magnification, or another lens', 2, 'You still deliver.'], ['Spray and hope', 0, 'Unreliable.'], ['Apologise and leave', 0, 'Rarely necessary.']]],
  ]),
  S('client', 'Client simulator', 'The client changes their mind. Handle it.', 'story', [
    ['“Can you just add the whole family? Same price.”', [['Say yes, and quote the extra time first', 2, 'Clear and fair.'], ['Say yes and resent it', 0, 'Scope creeps.'], ['Refuse flatly', 0, 'You lose goodwill.']]],
    ['“Send us all the unedited files.”', [['Point to the agreed deliverables and offer options', 2, 'The agreement does the arguing.'], ['Send everything', 0, 'Your edit is part of your work.'], ['Ignore the message', 0, 'Silence damages trust.']]],
    ['“We want to use these in a national advert.” You licensed them for a newsletter.', [['Discuss a new licence for the new use', 2, 'Use and fee are linked.'], ['Say nothing', 0, 'You give away value and certainty.'], ['Threaten them', 0, 'Talk first.']]],
  ]),
  S('event', 'Event workflow', 'From brief to delivery.', 'story', [
    ['Two weeks before: first step?', [['Agree a written brief and shot list', 2, 'Everyone knows what success is.'], ['Buy a new lens', 0, 'Not yet.'], ['Wait for the day', 0, 'Surprises follow.']]],
    ['The night before?', [['Charge, format cards, pack spares, check the venue time', 2, 'Boring and essential.'], ['Update camera firmware at midnight', 0, 'Never change the system just before a job.'], ['Nothing', 0, 'Flat batteries happen.']]],
    ['Straight after the event?', [['Back up to two places before editing', 2, 'Cards are not storage.'], ['Format the cards', 0, 'You have no copy yet.'], ['Post everything online', 0, 'Not before the client agrees.']]],
    ['Delivery?', [['A selected, consistent set, by the promised date', 2, 'Quality and reliability.'], ['Every frame taken', 0, 'The client has to do your edit.'], ['Whenever', 0, 'Deadlines matter.']]],
  ]),
  S('ethics', 'Ethics academy', 'Judgement calls without easy rules. Laws vary by place; this is about care.', 'story', [
    ['A child you do not know is playing beautifully in a park.', [['Speak to the parent before photographing', 2, 'Consent comes from the adult responsible.'], ['Shoot with a long lens so nobody notices', 0, 'Secrecy is the problem.'], ['Post it with the park’s name', 0, 'Identifies a child and a place.']]],
    ['A person is upset after an accident.', [['Help or give space; do not photograph for yourself', 2, 'Their need comes first.'], ['Take close-ups quickly', 0, 'It adds harm.'], ['Livestream it', 0, 'Much worse.']]],
    ['For a news story, you could remove a distracting bystander in editing.', [['Leave it: do not alter what happened', 2, 'News pictures are evidence.'], ['Remove it', 0, 'That changes the record.'], ['Remove it and say nothing', 0, 'Deceptive.']]],
    ['Someone asks you to delete a portrait of them.', [['Listen, and delete or agree something fair', 2, 'Trust matters more than one frame.'], ['Say you own it and walk away', 0, 'Even where lawful, think about the harm.'], ['Pretend to delete it', 0, 'Dishonest.']]],
  ]),
  S('brief', 'The unrepeatable moment', 'No second take.', 'camera', [
    ['A ring exchange starts in ten seconds. Your settings are for outdoors; you are now inside.', [['Switch to your indoor preset or auto ISO', 2, 'Ready in one move.'], ['Chimp and adjust slowly', 0, 'The ring is on.'], ['Fire flash at full power in their faces', 0, 'Distracting.']]],
    ['A guest steps into your line.', [['Move one step sideways and keep shooting', 2, 'Your feet are the fastest tool.'], ['Shout', 0, 'You are now the event.'], ['Wait', 0, 'It is over.']]],
    ['You are not sure you got it.', [['Stay for the next natural beat: the embrace', 2, 'Moments come in clusters.'], ['Ask them to repeat it immediately', 0, 'It will look acted.'], ['Review for five minutes', 0, 'You miss what follows.']]],
  ]),
  S('escape', 'Darkroom escape', 'Each right answer opens a door.', 'exposure', [
    ['Door one. From f/4 to f/8, the light becomes…', [['A quarter', 2, 'The lock clicks: two stops.'], ['Half', 0, 'Count the stops again.'], ['Double', 0, 'The wrong way.']]],
    ['Door two. 1/250 at ISO 400. At ISO 100, the same exposure needs…', [['1/60', 2, 'Two stops slower. It opens.'], ['1/1000', 0, 'That is darker still.'], ['1/125', 0, 'Only one stop.']]],
    ['Door three. The histogram is piled against the right edge.', [['Highlights are clipping', 2, 'The bolt slides.'], ['Shadows are crushed', 0, 'That is the left.'], ['Perfect exposure', 0, 'Not with a wall at the end.']]],
    ['Last door. Crop factor 1.5 with a 50 mm lens frames like…', [['75 mm', 2, 'Daylight. You are out.'], ['33 mm', 0, 'Multiply.'], ['50 mm', 0, 'Not on a smaller sensor.']]],
  ]),
  S('business', 'Business start-up', 'Four choices in your first year.', 'story', [
    ['How do you price your first job?', [['Cost of time, kit and travel, plus profit', 2, 'You can afford to keep going.'], ['As low as possible', 0, 'Hard to raise later.'], ['Copy a famous photographer', 0, 'Different market.']]],
    ['A friend asks for work with no agreement.', [['Write down scope, fee, use and date anyway', 2, 'Protects the friendship.'], ['Trust and shoot', 0, 'Memories differ.'], ['Refuse all friends', 0, 'Not necessary.']]],
    ['First profit arrives.', [['Keep money aside for tax, repairs and backup', 2, 'Boring survival.'], ['Buy the most expensive body', 0, 'Kit rarely brings clients.'], ['Spend it all', 0, 'No cushion.']]],
    ['How do you find more clients?', [['Show a focused portfolio and ask for referrals', 2, 'Clear and credible.'], ['Show every picture you have', 0, 'Weak work dilutes strong.'], ['Wait', 0, 'Quietly.']]],
  ]),
];
export const scoreScenario = (sc, picks) => ({ got: picks.reduce((a, p, i) => a + sc.steps[i][1][p][1], 0), max: sc.steps.length * 2 });
