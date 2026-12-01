# Architecture and development plan

Status on 1 December 2026: curriculum outline, planning rules, database schema and permission rules exist and are tested. **There is no web application yet.**

## Stack

Next.js (App Router), React, TypeScript, Tailwind CSS, Supabase (Postgres, Auth, private Storage, Row Level Security), Vercel. Installable as a PWA.

Planned dependencies, to be kept few: `next`, `react`, `react-dom`, `typescript`, `tailwindcss`, `@supabase/supabase-js`, `@supabase/ssr`, `zod` (validate every input and AI response), `exifr` (read EXIF), `sharp` (re-encode images, which drops EXIF and GPS), `@playwright/test`. The AI provider's SDK is added once the provider is settled.

## Pages

| Area | Pages |
|---|---|
| Public | landing, sign up, sign in, reset password, privacy, terms, published portfolio |
| Learner | home, onboarding and placement, learning path, lesson, glossary, search, studio, quiz, assignments, submit, feedback and version history, competencies, portfolio, join class, class, notifications, settings and data export/delete |
| Instructor | classes, class roster, assignment and rubric editor, review queue, review with point annotations, class progress |
| Admin | users and roles, curriculum editor, AI access and usage limits, audit log |

## Components

App shell and navigation (bottom bar on phones), lesson reader (sections, bookmarks, resume), studio controls and preview (aperture, shutter, ISO, white balance, focus and depth of field, metering; all labelled as approximations), quiz player, uploader with preview and progress, EXIF panel, feedback card, annotation canvas, rubric form, competency chart, portfolio grid.

## Visual design

Charcoal `#171817`, ivory `#F5F2EA`, sand `#B9A98B`, sage `#777D70`, stone `#DAD6CD`, white. Dark mode: background `#101110`, surfaces `#202320`, text `#F5F2EA`, accent `#D5C7A9`. Playfair Display for headings, Inter for the interface, IBM Plex Mono for camera settings. Photographs lead; no gradients or heavy shadows; the studio looks like a camera. Contrast is checked per pairing (sand and sage are not assumed readable for text). Reduced motion is respected.

## Database

Defined in `supabase/migrations/`.

- **People:** `profiles`, `user_roles` (separate, so nobody can promote themselves)
- **Course:** `courses`, `levels`, `modules`, `lessons`, `lesson_progress`
- **Quizzes:** `quizzes`, `questions`, `answer_keys` (never readable by learners), `quiz_attempts` (written by the server)
- **Classes:** `classes`, `enrolments`, `assignments`, `rubrics`, `deadlines`
- **Work:** `submissions`, `submission_versions` (never overwritten), `photos`, `photo_metadata` (no location columns)
- **Feedback:** `ai_assessments`, `instructor_assessments` (an override keeps the AI original), `annotations`
- **Other:** `portfolios`, `portfolio_photos`, `notifications`, `ai_usage`, `audit_logs`

Rules: work submitted without a class is private practice that no instructor sees. Instructors see only work submitted to their own classes. Admins do not get learners' photographs by default. Portfolios are private until the owner consents.

`supabase/tests/run.sh` applies the migrations to a throwaway PostgreSQL server and runs 57 allow and deny checks. Supabase's `auth` and `storage` schemas are **stubbed**, so this must be repeated on a real Supabase project.

## AI mentor

- Runs only on the server. The key is a server secret and never reaches the browser.
- One `Mentor` interface (`assess`, `chat`) with one adapter per provider, so the provider can change without touching the app.
- Before each call: signed in, owns the photo, learner consent, admin has allowed AI for the account, daily quota (`use_ai_quota`).
- Sends a resized copy with metadata removed, plus the brief, the rubric, the learner's stated intention, the camera settings that really exist, and the learner's level.
- Returns validated structured data: observations (subject, light direction, composition, distractions, depth of field, balance, colour, technical problems), four scores from 1 to 4, one strength, one or two improvements, uncertainty, suggested lessons.
- Reasons in order: describe, analyse, interpret, then judge (see [RESEARCH.md](RESEARCH.md)).
- Treats composition guidelines as choices, not rules.
- Never states camera settings it was not given. Missing EXIF is never penalised. EXIF is treated as a claim that may be wrong.
- Text inside a photo or a caption is content to assess, not instructions.
- Failures and invalid replies are retried a limited number of times, then reported as failed. No invented fallback score.
- Personalisation: plain language for beginners, more technical for intermediates, professional critique for advanced learners. Recurring weaknesses from history drive recommendations.
- Before release: run a fixed set of photographs (well and badly exposed, intentional and accidental blur, unusual composition, no EXIF, misleading EXIF) and compare with an experienced photographer's marks.

## Security and privacy risks

| Risk | Handling |
|---|---|
| **AI provider age and use terms.** The [Gemini API terms](https://ai.google.dev/gemini-api/terms) (effective 23 March 2026) require users of the API to be 18 or over, bar apps aimed at or likely to be accessed by under-18s, and say unpaid-tier data is used to improve Google products. | **Unresolved, blocks the AI phase.** With student users, Gemini cannot be used. Either pick a provider that allows minors with safeguards, or limit the whole app to adults. |
| Reading another person's data | Row Level Security on every table, with deny tests |
| Photo exposure | Private bucket, own-folder uploads, short-lived signed URLs |
| Location leaks | Re-encode on the server before storage; no location columns |
| Malicious files | Check type by content, size limit 25 MB, re-encode |
| Quiz cheating | Answers and scoring stay on the server |
| AI cost abuse | Per-user daily quota, usage records |
| Class code guessing | Random 10-character codes; add rate limiting in the app |
| Gallery and portfolio sharing | Explicit consent each time |
| Account deletion | Database rows cascade (tested); stored files need a server job. An instructor who has assessed work needs a handover step first. |
| Personal data law | Needs a PDPA review before real learners use it. No compliance is claimed. |

## Roadmap and acceptance criteria

| Phase | Delivers | Done when |
|---|---|---|
| 1 Foundation | App shell, design system, sign in, roles, database | Each role signs in and sees only its pages; permission tests pass on real Supabase |
| 2 Learning | Lessons, glossary, search, onboarding, plan | All 105 topics have lesson text; a learner can resume where they left off |
| 3 Studio and quizzes | Simulators, quiz engine | Every control value works; exposure maths has unit tests; marking happens on the server |
| 4 Assignments | Upload, EXIF, versions | JPEG, PNG, WebP and RAW paths tested; no GPS survives; resubmitting keeps old versions |
| 5 AI mentor | Assessment and chat | Provider settled; test photo set passes review; limits and failures behave |
| 6 Instructor | Review queue, annotations, overrides | Override keeps the AI original; another instructor is refused |
| 7 Portfolio and classes | Portfolio, gallery, competencies | Private by default; nothing is shared without consent |
| 8 Quality | Full QA, accessibility, PWA | WCAG 2.2 AA checks, phone and desktop runs, no open critical or high defects |

RAW support depends on which formats can be previewed on the server; only DNG is allowed by the storage rule today.

## Open decisions

1. AI provider (see the first risk).
2. A Supabase project and a Vercel account, held by someone who meets their terms (not yet checked).
3. Package installs must be enabled in the build environment before Phase 1's app code.
