// The founder page, opened from the logo.
import { ICONS } from './icons.js';
import { contactBlock } from './contact.js';
import { LESSON_LIST, UNITS } from './content.js';

const SHOTS = [
  ['best-jellyfish', 'Jellyfish', 'Sea nettle jellyfish glowing against a black aquarium', 900, 600],
  ['best-clownfish', 'Clownfish', 'A clownfish facing the camera against a soft blue background', 900, 600],
  ['best-bw-tree', 'Supertree, in black and white', 'Black and white view up into a Supertree walkway at night', 675, 900],
  ['mbs-bay', 'Marina Bay', 'Marina Bay Sands seen across the water', 900, 675],
  ['lily-blue', 'Water lily', 'A blue water lily among lily pads', 675, 900],
  ['boatman-river', 'By the river', 'A bronze boatman sculpture beside the Singapore River', 675, 900],
];
const PORTFOLIO = 'https://devadd2105-max.github.io/';

export function founderView(root, { signedIn }) {
  root.innerHTML = `<article class="founder">
    <header class="founderhero">
      <img src="assets/logo.png" alt="Shutterpath, Frames by Deva" width="300" height="279">
      <div><p class="kicker">The founder · Singapore</p><h1>Devadarshan</h1><p class="lead">Balamurugan Devadarshan: student, coder, photographer and creator of Shutterpath.</p>
        <a class="btn primary" href="#">${signedIn ? 'Back to today' : 'Start learning'} ${ICONS.arrow}</a></div>
    </header>

    <blockquote class="motto"><p>Photography is just drawing with light.</p><footer>Devadarshan · the word itself comes from the Greek for light and drawing</footer></blockquote>

    <section class="block"><div class="blockhead"><h2>Who I am</h2></div>
      <div class="aboutme"><img src="assets/founder-portrait.webp" alt="Portrait of Balamurugan Devadarshan, wearing glasses and a grey polo shirt" width="405" height="523">
      <div><p class="story">I'm Devadarshan, a student at St. Andrew's Junior College and President of its Infocomm Club. I led my school's photography team as Head of Photography from 2024 to 2025, and I write code with a growing interest in cybersecurity. Shutterpath is where photography and code meet.</p>
      <p class="story">As Head of Photography I tried to cultivate my juniors' love for photography as much as their technique.</p>
      <p class="muted">Away from the screen: Tamil speech, Taekwondo, swimming, guitar and a lot of reading, Sherlock Holmes especially.</p></div></div></section>

    <section class="block"><div class="blockhead"><h2>Through my lens</h2></div>
      <div class="myshots">${SHOTS.map(([f, title, alt, w, h]) => `<figure><img src="assets/founder-${f}.webp" alt="${alt}" width="${w}" height="${h}" loading="lazy"><figcaption>${title}</figcaption></figure>`).join('')}</div>
      <p><a href="${PORTFOLIO}#photography" target="_blank" rel="noopener noreferrer">See more on my portfolio</a></p></section>

    <section class="figures fourup" aria-label="Behind the lens">
      <div><b>180+</b><span>hours of service behind the lens</span></div>
      <div><b>50+</b><span>hours planning duties and guiding juniors</span></div>
      <div><b>7</b><span>lessons in Capture Beginnings, a course I co-created</span></div>
      <div><b>${LESSON_LIST.length}</b><span>lessons in Shutterpath so far</span></div></section>

    <section class="block"><div class="blockhead"><h2>Why Shutterpath exists</h2></div>
      <p class="story">Photography is easier to learn when each idea is small, tried straight away and followed by a real photograph. Shutterpath is built around that: read a little, play with the controls, then go out and shoot.</p></section>

    <section class="block"><div class="blockhead"><h2>The path so far</h2></div>
      <ol class="timeline">
        <li><b>2024</b><p>Became Head of Photography in the Publications and Media Club.</p></li>
        <li><b>2024</b><p>Co-created Capture Beginnings, a seven-lesson photography course for Secondary 2 to 4 students.</p></li>
        <li><b>2025</b><p>Continued leading the team and guiding junior photographers.</p></li>
        <li><b>2025</b><p>Received the Publications and Media Club's Certificate of Distinction.</p></li>
        <li><b>2026</b><p>Became President of the Infocomm Club at St. Andrew's Junior College.</p></li>
        <li><b>2026</b><p>Started building Shutterpath.</p></li>
      </ol></section>

    <section class="block"><div class="blockhead"><h2>What I want it to stand for</h2></div>
      <div class="doors">
        <div><h3>Seeing first</h3><p>Any camera is enough to start, including a phone.</p></div>
        <div><h3>Practice over theory</h3><p>Every chapter ends with a photograph you make yourself.</p></div>
        <div><h3>Honest feedback</h3><p>Automatic checks are labelled as guides, and your photos stay on your device unless you use cloud save.</p></div>
      </div></section>

    <section class="block"><div class="blockhead"><h2>Inside the app</h2></div>
      <ul class="plain">
        <li><b>Journey</b><small>${UNITS.length} chapters, from first shots to advanced craft</small></li>
        <li><b>Studio</b><small>A camera simulator, challenges, calculators and a pre-shoot checklist</small></li>
        <li><b>Library</b><small>Field guides, cheat sheets, editing room, photographers to study, colour and history</small></li>
        <li><b>Gallery</b><small>Your assignment photographs in one place</small></li>
      </ul></section>

    <section class="block"><div class="blockhead"><h2>Where it is going</h2></div>
      <ul class="plain">
        <li><b>Personal AI feedback on your photos</b><small>Planned, not built yet</small></li>
        <li><b>Online accounts and cloud save</b><small>New: under My Workspace, Account and cloud save</small></li>
        <li><b>Instructor classes online</b><small>Planned, not built yet</small></li>
        <li><b>More lessons</b><small>A longer curriculum is outlined</small></li>
      </ul></section>

    <section class="block">${contactBlock()}</section>

    <section class="block"><div class="blockhead"><h2>More about me</h2></div>
      <div class="row"><a class="btn" href="${PORTFOLIO}" target="_blank" rel="noopener noreferrer">My portfolio</a><a class="btn" href="https://github.com/devadd2105-max" target="_blank" rel="noopener noreferrer">GitHub</a></div></section>
  </article>`;
}
