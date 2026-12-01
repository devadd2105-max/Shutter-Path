\set ON_ERROR_STOP on
\pset footer off
create table public._results (n serial, name text, ok boolean);
grant all on public._results, public._results_n_seq to anon, authenticated, service_role;
-- helpers run as the current role, so row security applies to what they test
create function public.t_count(name text, q text, want int) returns void language plpgsql as $$
declare got int; begin execute 'select count(*) from (' || q || ') s' into got; insert into public._results (name, ok) values (name || case when got <> want then ' (got ' || got || ')' else '' end, got = want); end $$;
create function public.t_denied(name text, q text) returns void language plpgsql as $$
declare n int; begin execute q; get diagnostics n = row_count; insert into public._results (name, ok) values (name || case when n > 0 then ' (allowed!)' else '' end, n = 0);
exception when insufficient_privilege or check_violation or unique_violation or raise_exception then insert into public._results (name, ok) values (name, true); end $$;
create function public.t_allowed(name text, q text) returns void language plpgsql as $$
declare n int; begin execute q; get diagnostics n = row_count; insert into public._results (name, ok) values (name, n > 0);
exception when others then insert into public._results (name, ok) values (name || ' (' || sqlerrm || ')', false); end $$;

-- a: learner in teacher t's class; b: unrelated learner; u: other instructor; z: admin
insert into auth.users (id) select ('00000000-0000-0000-0000-00000000000' || c)::uuid from unnest(array['a','b','c','d','e']) c;
\set a '00000000-0000-0000-0000-00000000000a'
\set b '00000000-0000-0000-0000-00000000000b'
\set t '00000000-0000-0000-0000-00000000000c'
\set u '00000000-0000-0000-0000-00000000000d'
\set z '00000000-0000-0000-0000-00000000000e'
insert into user_roles values (:'t', 'instructor'), (:'u', 'instructor'), (:'z', 'admin');
select t_count('new accounts get a profile and learner role', 'select 1 from user_roles where role = ''learner''', 5);
insert into classes (id, instructor_id, name, join_code) values ('10000000-0000-0000-0000-000000000001', :'t', 'Class T', 'CODET'), ('10000000-0000-0000-0000-000000000002', :'u', 'Class U', 'CODEU');
insert into courses values ('photo', 'Photography'); insert into levels values (1, 'photo', 'First shots');
insert into modules values ('m1', 1, 'Basics', 1); insert into lessons values ('draft', 'm1', 'Draft', 1, '{}', false), ('live', 'm1', 'Live', 2, '{}', true);
insert into quizzes (id, title) values ('q', 'Quiz'); insert into questions (id, quiz_id, kind, prompt, concept) values ('q1', 'q', 'mc', '?', 'x');
insert into answer_keys values ('q1', '"a"', 'because');
insert into assignments (id, level_id, title, brief) values ('20000000-0000-0000-0000-000000000001', 1, 'Sharp', '{}');

set role authenticated;
select set_config('request.jwt.claim.sub', :'a', false);
select t_count('learner sees only own profile', 'select 1 from profiles', 1);
select t_denied('learner cannot make themselves admin', format('insert into user_roles values (%L, ''admin'')', :'a'));
select t_denied('learner cannot create a class', format('insert into classes (instructor_id, name) values (%L, ''x'')', :'a'));
select t_denied('learner cannot switch on their own AI access', 'update profiles set ai_allowed = true');
select t_count('classes are invisible before joining', 'select 1 from classes', 0);
select t_denied('wrong join code is refused', 'select join_class(''NOPE'')');
select t_allowed('right join code works', 'select join_class('' codet '')');
select t_count('learner now sees that class only', 'select 1 from classes', 1);
select t_count('drafts are hidden', 'select 1 from lessons', 1);
select t_count('answer keys cannot be read', 'select 1 from answer_keys', 0);
select t_denied('quiz scores cannot be written by learners', format('insert into quiz_attempts (user_id, quiz_id, answers, score) values (%L, ''q'', ''{}'', 1)', :'a'));
select t_denied('cannot submit into a class you are not in', format('insert into submissions (user_id, assignment_id, class_id) values (%L, ''20000000-0000-0000-0000-000000000001'', ''10000000-0000-0000-0000-000000000002'')', :'a'));
select t_denied('cannot submit as someone else', format('insert into submissions (user_id, assignment_id) values (%L, ''20000000-0000-0000-0000-000000000001'')', :'b'));
insert into submissions (id, user_id, assignment_id, class_id) values ('30000000-0000-0000-0000-000000000001', :'a', '20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001');
insert into submissions (id, user_id, assignment_id) values ('30000000-0000-0000-0000-000000000002', :'a', '20000000-0000-0000-0000-000000000001');
select t_denied('duplicate submission is refused', format('insert into submissions (user_id, assignment_id) values (%L, ''20000000-0000-0000-0000-000000000001'')', :'a'));
insert into submission_versions (id, submission_id, number) values ('40000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000001', 1), ('40000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000002', 1);
select t_denied('earlier version cannot be overwritten', 'update submission_versions set intention = ''changed''');
select t_denied('photo path must be in own folder', format('insert into photos (version_id, storage_path, kind, bytes) values (''40000000-0000-0000-0000-000000000001'', %L, ''jpeg'', 10)', :'b' || '/x.jpg'));
select t_denied('oversized photo is refused', format('insert into photos (version_id, storage_path, kind, bytes) values (''40000000-0000-0000-0000-000000000001'', %L, ''jpeg'', 99999999)', :'a' || '/big.jpg'));
insert into photos (id, version_id, storage_path, kind, bytes) values ('50000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000001', :'a' || '/class.jpg', 'jpeg', 10), ('50000000-0000-0000-0000-000000000002', '40000000-0000-0000-0000-000000000002', :'a' || '/private.jpg', 'jpeg', 10);
insert into storage.objects (bucket_id, name) values ('photos', :'a' || '/class.jpg'), ('photos', :'a' || '/private.jpg');
select t_denied('cannot upload into another folder', format('insert into storage.objects (bucket_id, name) values (''photos'', %L)', :'b' || '/x.jpg'));
select t_denied('learner cannot write an AI assessment', 'insert into ai_assessments (version_id, provider, model, scores, strength, improvements, explanation, uncertainty) values (''40000000-0000-0000-0000-000000000001'',''x'',''x'',''{}'',''x'',''[]'',''x'',''x'')');
select t_denied('learner cannot grade their own work', format('insert into instructor_assessments (version_id, instructor_id, verdict, scores) values (''40000000-0000-0000-0000-000000000001'', %L, ''approved'', ''{}'')', :'a'));
select t_denied('learner cannot reset their AI quota', 'delete from ai_usage');
select t_denied('learner cannot call the quota function', format('select use_ai_quota(%L, 999)', :'a'));
select t_denied('publishing a portfolio needs consent', format('insert into portfolios (user_id, is_public) values (%L, true)', :'a'));
insert into portfolios (user_id) values (:'a');

select set_config('request.jwt.claim.sub', :'b', false);
select t_count('other learner sees no submissions', 'select 1 from submissions', 0);
select t_count('other learner sees no photos', 'select 1 from photos', 0);
select t_count('other learner sees no files', 'select 1 from storage.objects', 0);
select t_count('private portfolio is hidden', 'select 1 from portfolios', 0);
select t_denied('cannot add a version to another submission', 'insert into submission_versions (submission_id, number) values (''30000000-0000-0000-0000-000000000001'', 2)');
select t_denied('cannot delete another submission', 'delete from submissions');

select set_config('request.jwt.claim.sub', :'t', false);
select t_count('instructor sees class submission, not private practice', 'select 1 from submissions', 1);
select t_count('instructor sees class photo only', 'select 1 from photos', 1);
select t_count('instructor reads class file only', 'select 1 from storage.objects', 1);
select t_count('instructor sees own and student profiles', 'select 1 from profiles', 2);
select t_allowed('instructor assesses', format('insert into instructor_assessments (version_id, instructor_id, verdict, scores) values (''40000000-0000-0000-0000-000000000001'', %L, ''revise'', ''{}'')', :'t'));
select t_allowed('instructor annotates a point on the photo', format('insert into annotations (photo_id, author_id, x, y, body) values (''50000000-0000-0000-0000-000000000001'', %L, 0.5, 0.25, ''Look here'')', :'t'));
select t_denied('annotation must be on the photo', format('insert into annotations (photo_id, author_id, x, y, body) values (''50000000-0000-0000-0000-000000000001'', %L, 1.5, 0, ''off'')', :'t'));
select t_denied('instructor cannot assess private practice', format('insert into instructor_assessments (version_id, instructor_id, verdict, scores) values (''40000000-0000-0000-0000-000000000002'', %L, ''approved'', ''{}'')', :'t'));
select t_denied('assessment history cannot be edited', 'update instructor_assessments set verdict = ''approved''');

select set_config('request.jwt.claim.sub', :'u', false);
select t_count('another instructor sees nothing of it', 'select 1 from submissions', 0);
select t_denied('another instructor cannot assess it', format('insert into instructor_assessments (version_id, instructor_id, verdict, scores) values (''40000000-0000-0000-0000-000000000001'', %L, ''approved'', ''{}'')', :'u'));

select set_config('request.jwt.claim.sub', :'a', false);
select t_count('learner sees the instructor feedback', 'select 1 from instructor_assessments', 1);
select t_count('learner sees the annotation', 'select 1 from annotations', 1);

select set_config('request.jwt.claim.sub', :'z', false);
select t_count('admin sees audit log', 'select 1 from audit_logs', 1);
select t_count('admin does not get private photos by default', 'select 1 from photos', 0);
select t_allowed('admin grants a role', format('insert into user_roles values (%L, ''instructor'')', :'b'));

reset role; set role anon; select set_config('request.jwt.claim.sub', '', false);
select t_denied('signed-out visitors read nothing private', 'select * from submissions');
select t_count('signed-out visitors see no private portfolio', 'select 1 from portfolios', 0);

reset role; set role service_role;
select t_count('no AI without consent', format('select 1 where use_ai_quota(%L, 2)', :'a'), 0);
update profiles set ai_consent_at = now() where id = :'a';
select t_count('consent alone is not enough', format('select 1 where use_ai_quota(%L, 2)', :'a'), 0);
update profiles set ai_allowed = true where id = :'a';
select t_count('first request allowed', format('select 1 where use_ai_quota(%L, 2)', :'a'), 1);
select t_count('second request allowed', format('select 1 where use_ai_quota(%L, 2)', :'a'), 1);
select t_count('third request refused', format('select 1 where use_ai_quota(%L, 2)', :'a'), 0);
reset role; set role authenticated; select set_config('request.jwt.claim.sub', :'t', false);
select t_denied('a class cannot be deleted from under its learners', 'delete from classes');
select t_allowed('teacher archives the class', 'update classes set archived_at = now()');
select set_config('request.jwt.claim.sub', :'b', false);
select t_denied('archived class cannot be joined', 'select join_class(''CODET'')');
reset role;
delete from auth.users where id = :'a';
select t_count('deleting an account removes the work and assessments', 'select 1 from submissions union all select 1 from photos union all select 1 from instructor_assessments union all select 1 from annotations union all select 1 from portfolios', 0);
select case when ok then 'ok  ' else 'FAIL' end as r, name from _results order by n;
select count(*) filter (where ok) as passed, count(*) filter (where not ok) as failed from _results;
