-- Row Level Security. Everything is denied unless a policy below allows it.
create schema if not exists private;

-- helpers run as owner so that policies can look across tables without recursing into each other
create function private.has_role(r public.app_role) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.user_roles where user_id = auth.uid() and role = r) $$;
create function private.teaches(c uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.classes where id = c and instructor_id = auth.uid()) $$;
create function private.enrolled(c uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.enrolments where class_id = c and user_id = auth.uid()) $$;
create function private.teaches_student(s uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.enrolments e join public.classes c on c.id = e.class_id where e.user_id = s and c.instructor_id = auth.uid()) $$;
create function private.owns_submission(s uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.submissions where id = s and user_id = auth.uid()) $$;
create function private.can_review_submission(s uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.submissions x join public.classes c on c.id = x.class_id where x.id = s and c.instructor_id = auth.uid()) $$;
create function private.version_submission(v uuid) returns uuid language sql stable security definer set search_path = '' as
$$ select submission_id from public.submission_versions where id = v $$;
create function private.photo_submission(p uuid) returns uuid language sql stable security definer set search_path = '' as
$$ select v.submission_id from public.photos ph join public.submission_versions v on v.id = ph.version_id where ph.id = p $$;
grant usage on schema private to authenticated;
grant execute on all functions in schema private to authenticated;

do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;

-- people
grant select, update (display_name, equipment, minutes_per_week, start_level, ai_consent_at) on public.profiles to authenticated;
create policy "own or taught or admin" on public.profiles for select to authenticated using (id = auth.uid() or private.teaches_student(id) or private.has_role('admin'));
create policy "edit own" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
grant select, insert, delete on public.user_roles to authenticated;
create policy "see own roles" on public.user_roles for select to authenticated using (user_id = auth.uid() or private.has_role('admin'));
create policy "admin grants" on public.user_roles for insert to authenticated with check (private.has_role('admin'));
create policy "admin revokes" on public.user_roles for delete to authenticated using (private.has_role('admin'));

-- curriculum: signed-in people read published material, admins manage it
grant select, insert, update, delete on public.courses, public.levels, public.modules, public.lessons, public.quizzes, public.questions, public.answer_keys to authenticated;
create policy "read" on public.courses for select to authenticated using (true);
create policy "read" on public.levels for select to authenticated using (true);
create policy "read" on public.modules for select to authenticated using (true);
create policy "read published" on public.lessons for select to authenticated using (published or private.has_role('admin'));
create policy "read" on public.quizzes for select to authenticated using (true);
create policy "read" on public.questions for select to authenticated using (true);
do $$ declare t text; begin
  foreach t in array array['courses','levels','modules','lessons','quizzes','questions','answer_keys'] loop
    execute format($f$create policy "admin manages" on public.%I for all to authenticated using (private.has_role('admin')) with check (private.has_role('admin'))$f$, t);
  end loop;
end $$;

-- progress and quizzes: the server writes attempts (it holds the answers)
grant select, insert, update, delete on public.lesson_progress to authenticated;
create policy "own progress" on public.lesson_progress for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "instructor reads" on public.lesson_progress for select to authenticated using (private.teaches_student(user_id));
grant select on public.quiz_attempts to authenticated;
create policy "own or taught" on public.quiz_attempts for select to authenticated using (user_id = auth.uid() or private.teaches_student(user_id));

-- classes
grant select, insert, update (name, archived_at) on public.classes to authenticated;
create policy "teacher or member sees" on public.classes for select to authenticated using (instructor_id = auth.uid() or private.enrolled(id) or private.has_role('admin'));
create policy "instructors create" on public.classes for insert to authenticated with check (instructor_id = auth.uid() and private.has_role('instructor'));
create policy "teacher edits" on public.classes for update to authenticated using (instructor_id = auth.uid()) with check (instructor_id = auth.uid());
grant select, delete on public.enrolments to authenticated;
create policy "own or teacher" on public.enrolments for select to authenticated using (user_id = auth.uid() or private.teaches(class_id));
create policy "leave or remove" on public.enrolments for delete to authenticated using (user_id = auth.uid() or private.teaches(class_id));

-- the only way to join: you must already know the code
create function public.join_class(code text) returns uuid language plpgsql security definer set search_path = '' as $$
declare c uuid;
begin
  if auth.uid() is null then raise exception 'sign in first'; end if;
  select id into c from public.classes where join_code = upper(trim(code)) and archived_at is null;
  if c is null then raise exception 'no class has that code'; end if;
  insert into public.enrolments (class_id, user_id) values (c, auth.uid()) on conflict do nothing;
  insert into public.audit_logs (actor_id, action, detail) values (auth.uid(), 'class.join', jsonb_build_object('class', c));
  return c;
end $$;
revoke execute on function public.join_class(text) from public, anon;
grant execute on function public.join_class(text) to authenticated;

grant select, insert, update, delete on public.rubrics, public.assignments, public.deadlines to authenticated;
create policy "read shared or own" on public.rubrics for select to authenticated using (owner_id is null or owner_id = auth.uid() or exists (select 1 from public.assignments a where a.rubric_id = rubrics.id));
create policy "own rubric" on public.rubrics for all to authenticated using (owner_id = auth.uid() and private.has_role('instructor')) with check (owner_id = auth.uid() and private.has_role('instructor'));
create policy "platform or my class" on public.assignments for select to authenticated using (class_id is null or private.enrolled(class_id) or private.teaches(class_id));
create policy "teacher manages" on public.assignments for all to authenticated using (private.teaches(class_id)) with check (private.teaches(class_id));
create policy "admin manages" on public.assignments for all to authenticated using (private.has_role('admin')) with check (private.has_role('admin'));
create policy "member reads" on public.deadlines for select to authenticated using (private.enrolled(class_id) or private.teaches(class_id));
create policy "teacher sets" on public.deadlines for all to authenticated using (private.teaches(class_id)) with check (private.teaches(class_id));

-- submissions
grant select, insert, update (review_requested_at, gallery_consent_at), delete on public.submissions to authenticated;
create policy "own or reviewer" on public.submissions for select to authenticated using (user_id = auth.uid() or private.teaches(class_id));
create policy "submit as self" on public.submissions for insert to authenticated with check (
  user_id = auth.uid() and (class_id is null or private.enrolled(class_id))
  and exists (select 1 from public.assignments a where a.id = assignment_id and (a.class_id is null or a.class_id = submissions.class_id)));
create policy "owner flags" on public.submissions for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "owner deletes" on public.submissions for delete to authenticated using (user_id = auth.uid());
-- no classmate access yet: the class gallery (Phase 7) will add it, limited to consented entries

grant select, insert on public.submission_versions, public.photos to authenticated;
create policy "own or reviewer" on public.submission_versions for select to authenticated using (private.owns_submission(submission_id) or private.can_review_submission(submission_id));
create policy "own versions" on public.submission_versions for insert to authenticated with check (private.owns_submission(submission_id));
create policy "own or reviewer" on public.photos for select to authenticated using (private.owns_submission(private.version_submission(version_id)) or private.can_review_submission(private.version_submission(version_id)));
-- the file path must sit in the uploader's own folder
create policy "own photos" on public.photos for insert to authenticated with check (private.owns_submission(private.version_submission(version_id)) and split_part(storage_path, '/', 1) = auth.uid()::text);
grant select on public.photo_metadata, public.ai_assessments to authenticated;
create policy "own or reviewer" on public.photo_metadata for select to authenticated using (private.owns_submission(private.photo_submission(photo_id)) or private.can_review_submission(private.photo_submission(photo_id)));
create policy "own or reviewer" on public.ai_assessments for select to authenticated using (private.owns_submission(private.version_submission(version_id)) or private.can_review_submission(private.version_submission(version_id)));

-- human review: only the class instructor writes, and nobody edits history
grant select, insert on public.instructor_assessments, public.annotations to authenticated;
create policy "own or reviewer" on public.instructor_assessments for select to authenticated using (private.owns_submission(private.version_submission(version_id)) or private.can_review_submission(private.version_submission(version_id)));
create policy "reviewer writes" on public.instructor_assessments for insert to authenticated with check (instructor_id = auth.uid() and private.can_review_submission(private.version_submission(version_id))
  and (overrides_ai_assessment is null or exists (select 1 from public.ai_assessments a where a.id = overrides_ai_assessment and a.version_id = instructor_assessments.version_id)));
create policy "own or reviewer" on public.annotations for select to authenticated using (private.owns_submission(private.photo_submission(photo_id)) or private.can_review_submission(private.photo_submission(photo_id)));
create policy "reviewer annotates" on public.annotations for insert to authenticated with check (author_id = auth.uid() and private.can_review_submission(private.photo_submission(photo_id)));

-- portfolios are private until the owner consents to publish
grant select, insert, update, delete on public.portfolios, public.portfolio_photos to authenticated;
grant select on public.portfolios, public.portfolio_photos to anon;
create policy "own" on public.portfolios for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "published" on public.portfolios for select to anon, authenticated using (is_public);
create policy "own" on public.portfolio_photos for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid() and private.owns_submission(private.photo_submission(photo_id)));
create policy "published" on public.portfolio_photos for select to anon, authenticated using (exists (select 1 from public.portfolios p where p.user_id = portfolio_photos.user_id and p.is_public));

grant select, update (read_at) on public.notifications to authenticated;
create policy "own" on public.notifications for select to authenticated using (user_id = auth.uid());
create policy "mark read" on public.notifications for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select on public.ai_usage, public.audit_logs to authenticated;
create policy "own or admin" on public.ai_usage for select to authenticated using (user_id = auth.uid() or private.has_role('admin'));
create policy "admin" on public.audit_logs for select to authenticated using (private.has_role('admin'));

-- called by the server before every AI request; returns false once today's limit is used up
create function public.use_ai_quota(who uuid, daily_limit int) returns boolean language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if daily_limit < 1 or not exists (select 1 from public.profiles where id = who and ai_consent_at is not null and ai_allowed) then return false; end if;
  insert into public.ai_usage as u (user_id, day, used) values (who, (now() at time zone 'Asia/Singapore')::date, 1)
    on conflict (user_id, day) do update set used = u.used + 1 where u.used < daily_limit returning used into n;
  return n is not null;
end $$;
revoke execute on function public.use_ai_quota(uuid, int) from public, anon, authenticated;
grant execute on function public.use_ai_quota(uuid, int) to service_role;

-- every new account starts as a learner
create function private.on_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name) values (new.id, coalesce(nullif(left(new.raw_user_meta_data ->> 'display_name', 60), ''), 'Photographer'));
  insert into public.user_roles (user_id, role) values (new.id, 'learner');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function private.on_new_user();

-- private photo storage: you write and delete only inside your own folder; reviewers can read submitted files
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('photos', 'photos', false, 26214400, array['image/jpeg','image/png','image/webp','image/x-adobe-dng']);
create policy "upload to own folder" on storage.objects for insert to authenticated with check (bucket_id = 'photos' and split_part(name, '/', 1) = auth.uid()::text);
create policy "delete own files" on storage.objects for delete to authenticated using (bucket_id = 'photos' and split_part(name, '/', 1) = auth.uid()::text);
create policy "read own or to review" on storage.objects for select to authenticated using (bucket_id = 'photos' and (
  split_part(name, '/', 1) = auth.uid()::text
  or exists (select 1 from public.photos p where p.storage_path = name and private.can_review_submission(private.photo_submission(p.id)))));
