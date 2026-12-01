// Ways to reach the founder. The address is put together at run time to keep simple spam scrapers off it.
import { esc } from './util.js';

export const address = () => ['framesbydeva', 'gmail.com'].join('@');
const TOPICS = [['Help with my photography journey', 'Ask for help'], ['A question about photography', 'Ask a question'], ['A suggestion for Shutterpath', 'Suggest an improvement'], ['I could use some encouragement', 'Get encouragement']];
export const mailto = (subject) => `mailto:${address()}?subject=${encodeURIComponent(`Shutterpath: ${subject}`)}`;

export const contactBlock = () => `<section class="panel contactme"><h3>Talk to Deva</h3>
  <p>Stuck, curious, got an idea for Shutterpath, or feeling discouraged about your photographs? Email me.</p>
  <div class="row">${TOPICS.map(([subject, label]) => `<a class="btn" href="${esc(mailto(subject))}">${label}</a>`).join('')}</div>
  <p class="muted">Or write to <b class="addr">${address()}</b>. I am a fellow photographer, not a counsellor, and replies may take a while. Do not send passwords or other people’s private details. If you are under 18, let a parent or trusted adult know before you write.</p>
  <p class="muted">If things feel heavier than photography, please talk to someone now. In Singapore: national mindline 1771 or Samaritans of Singapore 1767, both 24 hours; call 995 if someone is in immediate danger. Elsewhere, use your local crisis or emergency line.</p></section>`;

export const CONTACT = { id: 'contact', name: 'Talk to Deva', blurb: 'Help, questions, suggestions and encouragement by email.', colour: '#e2733b', render: (box) => { box.innerHTML = contactBlock(); }, lessons: [] };
