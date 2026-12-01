// Notifications are worked out from saved progress whenever the app is open. There is no server, so nothing is pushed.
import { UNITS } from './content.js';
import * as S from './store.js';
import * as P from './personal.js';
import { storyOfDay } from './daily.js';
import { NEWS, NEWS_CHECKED } from './news.js';

export function notices(state, { due = 0, now = Date.now() } = {}) {
  const today = S.dayKey(now), streak = S.streak(state, now), out = [];
  const add = (id, title, body, href) => out.push({ id, title, body, href });
  if (!state.days[today]) {
    if (streak) add(`streak:${today}`, `Keep your ${streak}-day streak`, 'Finish one lesson or a practice round before midnight.', '#');
    else if (Object.keys(state.days).length) add(`restart:${today}`, 'Start a new streak', 'One lesson today is day one.', '#');
  }
  if (S.MILESTONES.includes(streak) && state.days[today]) add(`milestone:${streak}:${today}`, `${streak} days in a row`, 'A streak milestone. Well done.', '#streak');
  if (due) add(`review:${today}`, `${due} question${due === 1 ? '' : 's'} ready to revisit`, 'Questions you missed come back so they stick.', '#review');
  for (const u of UNITS) if (u.lessons.every((l) => state.done[l.id]) && !S.passedWork(state, u.id)) add(`assign:${u.id}`, `Photo assignment ready: ${u.title}`, 'You have finished the lessons. Now take the pictures.', `#assign/${u.id}`);
  const week = P.weekCount(state, now), target = P.weekTarget(state);
  if (week >= target) add(`goal:${today}`, 'Weekly goal reached', `${week} lessons in the last seven days.`, '#streak');
  else if (week) add(`goal:${today}`, `${target - week} to your weekly goal`, `${week} of ${target} lessons in the last seven days.`, '#path');
  const story = storyOfDay(new Date(now));
  add(`photo:${today}`, 'Photo of the day', `${story.title}, ${story.year}.`, '#daily');
  add(`news:${NEWS_CHECKED}`, 'From the publications', `${NEWS.length} stories worth reading.`, '#daily/news');
  return out;
}
export const unread = (state, list) => list.filter((n) => !state.seen?.[n.id]);

/** A calendar file with a daily repeating reminder at the learner's chosen time (local time). */
export function reminderIcs(time, url, now = new Date()) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new Error('Choose a time.');
  const day = S.dayKey(now).replace(/-/g, ''), stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Shutterpath//Reminder//EN', 'BEGIN:VEVENT', 'UID:daily-reminder@shutterpath', `DTSTAMP:${stamp}`,
    `DTSTART:${day}T${time.replace(':', '')}00`, 'DURATION:PT10M', 'RRULE:FREQ=DAILY', 'SUMMARY:Shutterpath: one lesson', `DESCRIPTION:Keep your streak. ${url}`,
    'BEGIN:VALARM', 'TRIGGER:PT0M', 'ACTION:DISPLAY', 'DESCRIPTION:Shutterpath: one lesson', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
}
