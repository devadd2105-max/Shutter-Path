// The founder page, opened from the logo.
import { ICONS } from './icons.js';
import { LESSON_LIST, UNITS } from './content.js';

export function founderView(root, { signedIn }) {
  root.innerHTML = `<article class="founder">
    <header class="founderhero">
      <img src="assets/logo.png" alt="Shutterpath, Frames by Deva" width="300" height="279">
      <div><p class="kicker">The founder · Singapore</p><h1>Deva</h1><p class="lead">Balamurugan Devadarshan, photographer and creator of Shutterpath.</p>
        <a class="btn primary" href="#">${signedIn ? 'Back to today' : 'Start learning'} ${ICONS.arrow}</a></div>
    </header>

    <section class="block"><div class="blockhead"><h2>Who I am</h2></div>
      <p class="story">I'm Deva. I led my school's photography team as Head of Photography from 2024 to 2025, and I write code as well. Shutterpath is where those two meet.</p></section>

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
        <li><b>2026</b><p>Started building Shutterpath.</p></li>
      </ol></section>

    <section class="block"><div class="blockhead"><h2>What I want it to stand for</h2></div>
      <div class="doors">
        <div><h3>Seeing first</h3><p>Any camera is enough to start, including a phone.</p></div>
        <div><h3>Practice over theory</h3><p>Every chapter ends with a photograph you make yourself.</p></div>
        <div><h3>Honest feedback</h3><p>Automatic checks are labelled as guides, and your photos stay on your device.</p></div>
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
        <li><b>Online accounts and instructor classes</b><small>Planned, not built yet</small></li>
        <li><b>More lessons</b><small>A longer curriculum is outlined</small></li>
      </ul></section>
  </article>`;
}
