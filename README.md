# Shutterpath

Learn photography a short lesson at a time, then prove it with real photos. No build step, no server, no accounts.

**Live site:** https://devadd2105-max.github.io/Shutter-Path/ (once GitHub Pages is turned on)

## What is in it
- A login screen with separate profiles per device, a dashboard and a photo gallery.
- 7 levels, 22 lessons: first shots, exposure, composition, light and colour, lenses and gear, genres, advanced craft.
- Exercises: multiple choice, true or false, matching, ordering, tap-the-frame, picture choice, and a camera simulator.
- XP, daily goal, streaks, hearts, badges, spaced review of missed questions, and "test in" to skip ahead.
- Light and dark modes: follows your device until you pick one with the button in the top bar.
- A photo task per level, checked on the device with the analysis engine from [Focal](https://github.com/devadd2105-max/Focal) plus camera data.
- Instructor review by file: learner saves a file, instructor scores it and sends a feedback file back.

## Limits
- Automatic checks are rules, not an AI judge. They cannot judge story, expression or originality.
- Camera data is often missing (screenshots, messaging apps). Missing data never fails a task.
- Logins are local profiles, not online accounts. The passcode is stored as a salted PBKDF2 hash, but the progress data is not encrypted.
- Progress lives in one browser. Clearing site data erases it.
- Instructor mode has no classes or logins. Files are not signed, so they are not proof of a grade.
- Photos of real cameras have not been tested yet.

## Run
    python3 -m http.server 8000      # then open http://localhost:8000
    node --test tests/*.test.mjs
    python3 tools/e2e.py             # needs Playwright

After changing files run `python3 tools/build-sw.py`. To host it, turn on GitHub Pages for the main branch.

## Licence
MIT. The files in `js/focal/` come from Focal. Inter is under the SIL Open Font License.
