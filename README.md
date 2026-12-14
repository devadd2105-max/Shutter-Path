# Shutterpath

Learn photography a short lesson at a time, then prove it with real photos. No build step. Everything works without an account; optional cloud save uses Supabase (`supabase/sync.sql`, `js/cloud-config.js`).

**Live site:** https://devadd2105-max.github.io/Shutter-Path/ (once GitHub Pages is turned on)

## What is in it
- **Today:** a personal dashboard built from your experience, camera, weekly time and interests: next lesson, weekly plan, questions to revisit, next assignment, shot of the day, project ideas and a fun fact.
- **Daily:** a photo of the day with its story (12 public-domain historic photographs in rotation), Wikimedia Commons' live picture of the day, and a hand-picked, dated list of stories from photography publications (`js/news.js`; update it by hand).
- **Streak and notifications:** current and longest streak, a month calendar, milestones, an in-app notification list and a downloadable daily calendar reminder. There is no server, so nothing is pushed while the app is closed.
- **Journey:** 7 chapters, 29 lessons, nothing locked. Multiple choice, true or false, matching, ordering, tap-the-frame, picture choice and a camera simulator, with spaced review of missed questions.
- **Studio:** a free exposure playground, six challenges, and depth-of-field and equivalent-exposure calculators.
- **Library:** field guides, project ideas, a searchable glossary, a history timeline, fun facts and photo credits.
- **Gallery and assignments:** a photo task per chapter, checked on the device with the analysis engine from [Focal](https://github.com/devadd2105-max/Focal) plus camera data.
- **Field tools:** camera challenges with a live histogram, sensor and light-modifier controls, dynamic range, colour harmony and grading, edge check, drawing the light over a picture, ND, time-lapse and sun calculators, field cards.
- **Study:** a ten-week photo class, a twelve-stage syllabus, genre playbooks, recreate-this-shot plans, composition and lighting terms, connected ideas and a searchable list of outside resources.
- A darkroom look (dark by default, light available) with a colour of the day.
- A founder page (select the logo), cheat sheets, an editing guide, photographers to study and a pre-shoot checklist.
- Instructor review by file, local profiles.

## Limits
- Outside resources are mostly unchecked and labelled that way in the app.
- Automatic checks are rules, not an AI judge. They cannot judge story, expression or originality.
- Camera data is often missing (screenshots, messaging apps). Missing data never fails a task.
- Logins are local profiles, not online accounts. The passcode is stored as a salted PBKDF2 hash, but the progress data is not encrypted.
- Progress lives in one browser. Clearing site data erases it.
- Instructor mode has no classes or logins. Files are not signed, so they are not proof of a grade.
- The simulator and calculators are teaching approximations.
- Library text was written from general knowledge and has not been checked line by line against sources.
- Chapter photographs and the photo of the day load from Wikimedia Commons (the daily picture through api.wikimedia.org) and the typeface from Google Fonts, so those services see visitors' requests. Offline, the pictures are missing.
- The publications list is updated by hand, so it ages; the date it was checked is shown in the app.
- Photos of real cameras have not been tested yet.

## Run
    python3 -m http.server 8000      # then open http://localhost:8000
    node --test tests/*.test.mjs
    python3 tools/e2e.py             # needs Playwright

After changing files run `python3 tools/build-sw.py`. To host it, turn on GitHub Pages for the main branch.

## Licence
MIT for the code. The files in `js/focal/` come from Focal. Inter and Source Sans 3 are under the SIL Open Font License. Photographs keep their own Creative Commons licences, listed in `js/photos.js` and in the app under Library, Photo credits.

## Works with Focal

Photo analysis shows what Focal's checks found and can send the photo to Focal for the full report, or receive one from it, without uploading. Refresh the shared engine with `python3 tools/sync-focal.py ../Focal`, then `python3 tools/build-sw.py`.
