-- Shutterpath platform: schema. Runs on Supabase (auth.users, auth.uid() and storage are provided there).
create type public.app_role as enum ('learner', 'instructor', 'admin');
create type public.submission_kind as enum ('jpeg', 'png', 'webp', 'raw');
create type public.verdict as enum ('approved', 'revise', 'rejected');

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 60),
  equipment text not null default 'phone' check (equipment in ('phone', 'manual-camera')),
  minutes_per_week int not null default 60 check (minutes_per_week between 15 and 2000),
  start_level int check (start_level between 1 and 7),
  ai_consent_at timestamptz,            -- set by the learner before any photo goes to an AI provider
  ai_allowed boolean not null default false, -- set by the server for an admin; consent alone is not enough
  created_at timestamptz not null default now()
);
-- roles live apart from profiles so that nobody can promote themselves by editing their profile
create table public.user_roles (user_id uuid not null references public.profiles on delete cascade, role public.app_role not null, primary key (user_id, role));

create table public.courses (id text primary key, title text not null);
create table public.levels (id int primary key check (id between 1 and 99), course_id text not null references public.courses, title text not null);
create table public.modules (id text primary key, level_id int not null references public.levels, title text not null, position int not null);
create table public.lessons (id text primary key, module_id text not null references public.modules, title text not null, position int not null, body jsonb not null, published boolean not null default false);
create table public.lesson_progress (
  user_id uuid not null references public.profiles on delete cascade, lesson_id text not null references public.lessons on delete cascade,
  sections_done int[] not null default '{}', last_section int not null default 0, bookmarked boolean not null default false,
  completed_at timestamptz, updated_at timestamptz not null default now(), primary key (user_id, lesson_id));

create table public.quizzes (id text primary key, lesson_id text references public.lessons on delete cascade, title text not null, seconds_limit int check (seconds_limit > 0));
create table public.questions (id text primary key, quiz_id text not null references public.quizzes on delete cascade, kind text not null, prompt text not null, options jsonb not null default '[]', difficulty int not null default 1 check (difficulty between 1 and 3), concept text not null);
-- answers are kept apart: learners can never read this table, the server marks quizzes
create table public.answer_keys (question_id text primary key references public.questions on delete cascade, answer jsonb not null, explanation text not null);
create table public.quiz_attempts (id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles on delete cascade, quiz_id text not null references public.quizzes, answers jsonb not null, score numeric not null check (score between 0 and 1), created_at timestamptz not null default now());

create table public.classes (id uuid primary key default gen_random_uuid(), instructor_id uuid not null references public.profiles, name text not null check (char_length(name) between 1 and 80), join_code text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)), archived_at timestamptz, created_at timestamptz not null default now()); -- archived, never deleted: learners' work points here
create table public.enrolments (class_id uuid not null references public.classes on delete cascade, user_id uuid not null references public.profiles on delete cascade, joined_at timestamptz not null default now(), primary key (class_id, user_id));
create table public.rubrics (id uuid primary key default gen_random_uuid(), owner_id uuid references public.profiles on delete cascade, title text not null, criteria jsonb not null);
create table public.assignments (id uuid primary key default gen_random_uuid(), level_id int references public.levels, class_id uuid references public.classes on delete cascade, rubric_id uuid references public.rubrics, title text not null, brief jsonb not null, photos_required int not null default 1 check (photos_required between 1 and 10), needs_manual boolean not null default false, created_at timestamptz not null default now());
create table public.deadlines (assignment_id uuid not null references public.assignments on delete cascade, class_id uuid not null references public.classes on delete cascade, due_at timestamptz not null, primary key (assignment_id, class_id));

-- a null class_id is private practice: no instructor can see it
create table public.submissions (id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles on delete cascade, assignment_id uuid not null references public.assignments, class_id uuid references public.classes, review_requested_at timestamptz, gallery_consent_at timestamptz, created_at timestamptz not null default now(), unique nulls not distinct (user_id, assignment_id, class_id));
-- versions are never updated: a resubmission is a new row
create table public.submission_versions (id uuid primary key default gen_random_uuid(), submission_id uuid not null references public.submissions on delete cascade, number int not null check (number > 0), intention text not null default '' check (char_length(intention) <= 2000), created_at timestamptz not null default now(), unique (submission_id, number));
create table public.photos (id uuid primary key default gen_random_uuid(), version_id uuid not null references public.submission_versions on delete cascade, position int not null default 1, storage_path text not null unique, kind public.submission_kind not null, bytes int not null check (bytes between 1 and 26214400), width int, height int);
-- no location columns on purpose: GPS is discarded before anything is stored
create table public.photo_metadata (photo_id uuid primary key references public.photos on delete cascade, make text, model text, lens text, focal_mm numeric, aperture numeric, shutter_s numeric, iso int, exposure_comp numeric, flash boolean, taken_at timestamptz);
create table public.ai_assessments (id uuid primary key default gen_random_uuid(), version_id uuid not null references public.submission_versions on delete cascade, provider text not null, model text not null, scores jsonb not null, strength text not null, improvements jsonb not null, explanation text not null, uncertainty text not null, created_at timestamptz not null default now());
create table public.instructor_assessments (id uuid primary key default gen_random_uuid(), version_id uuid not null references public.submission_versions on delete cascade, instructor_id uuid not null references public.profiles, verdict public.verdict not null, scores jsonb not null, feedback text not null default '', overrides_ai_assessment uuid references public.ai_assessments, created_at timestamptz not null default now());
create table public.annotations (id uuid primary key default gen_random_uuid(), photo_id uuid not null references public.photos on delete cascade, author_id uuid not null references public.profiles, x numeric not null check (x between 0 and 1), y numeric not null check (y between 0 and 1), body text not null check (char_length(body) between 1 and 1000), created_at timestamptz not null default now());

create table public.portfolios (user_id uuid primary key references public.profiles on delete cascade, is_public boolean not null default false, public_consent_at timestamptz, check (not is_public or public_consent_at is not null));
create table public.portfolio_photos (id uuid primary key default gen_random_uuid(), user_id uuid not null references public.portfolios on delete cascade, photo_id uuid not null references public.photos on delete cascade, collection text, caption text, genre text, reflection text, featured boolean not null default false, unique (user_id, photo_id));
create table public.notifications (id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles on delete cascade, body text not null, read_at timestamptz, created_at timestamptz not null default now());
create table public.ai_usage (user_id uuid not null references public.profiles on delete cascade, day date not null, used int not null default 0, primary key (user_id, day));
create table public.audit_logs (id bigint generated always as identity primary key, actor_id uuid, action text not null, detail jsonb not null default '{}', created_at timestamptz not null default now());

create index on public.enrolments (user_id);
create index on public.classes (instructor_id);
create index on public.submissions (class_id);
create index on public.submissions (user_id);
create index on public.photos (version_id);
create index on public.ai_assessments (version_id);
create index on public.instructor_assessments (version_id);
create index on public.annotations (photo_id);
create index on public.quiz_attempts (user_id, quiz_id);
create index on public.notifications (user_id, created_at desc);
