-- Shutterpath anonymous usage counts. No names, emails, photos or answers are stored.
-- A browser sends only: a random id, and five counts. Only the owner can read totals.

create table if not exists public.usage_devices (
  device uuid primary key,
  first_seen date not null default current_date,
  last_seen date not null default current_date,
  days_active int not null default 1 check (days_active between 1 and 100000),
  lessons int not null default 0 check (lessons between 0 and 100),
  modules int not null default 0 check (modules between 0 and 12),
  tasks int not null default 0 check (tasks between 0 and 100),
  reflections int not null default 0 check (reflections between 0 and 100)
);
alter table public.usage_devices enable row level security;
revoke all on public.usage_devices from anon, authenticated;

create table if not exists public.usage_owner (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table public.usage_owner enable row level security;
revoke all on public.usage_owner from anon, authenticated;

-- Anyone's browser may report its own counts. The function clamps and validates them.
create or replace function public.report_usage(p_device uuid, p_lessons int, p_modules int, p_tasks int, p_reflections int)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_device is null then return; end if;
  insert into public.usage_devices as u (device, lessons, modules, tasks, reflections)
  values (p_device, greatest(0, least(100, coalesce(p_lessons, 0))), greatest(0, least(12, coalesce(p_modules, 0))),
          greatest(0, least(100, coalesce(p_tasks, 0))), greatest(0, least(100, coalesce(p_reflections, 0))))
  on conflict (device) do update set
    days_active = u.days_active + case when u.last_seen < current_date then 1 else 0 end,
    last_seen = current_date,
    lessons = excluded.lessons, modules = excluded.modules, tasks = excluded.tasks, reflections = excluded.reflections;
end $$;
revoke all on function public.report_usage(uuid, int, int, int, int) from public;
grant execute on function public.report_usage(uuid, int, int, int, int) to anon, authenticated;

-- The first signed-in person to call this becomes the owner. Do it right after you sign up.
create or replace function public.claim_owner()
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then return false; end if;
  if exists (select 1 from public.usage_owner) then
    return exists (select 1 from public.usage_owner where user_id = auth.uid());
  end if;
  insert into public.usage_owner (user_id) values (auth.uid());
  return true;
end $$;
revoke all on function public.claim_owner() from public, anon;
grant execute on function public.claim_owner() to authenticated;

create or replace function public.is_usage_owner()
returns boolean language sql security definer set search_path = '' stable as $$
  select exists (select 1 from public.usage_owner where user_id = auth.uid());
$$;
revoke all on function public.is_usage_owner() from public, anon;
grant execute on function public.is_usage_owner() to authenticated;

-- Totals only, never one person's row. Owner only.
create or replace function public.usage_summary()
returns jsonb language plpgsql security definer set search_path = '' stable as $$
declare r jsonb;
begin
  if not exists (select 1 from public.usage_owner where user_id = auth.uid()) then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  select jsonb_build_object(
    'total', count(*),
    'today', count(*) filter (where last_seen = current_date),
    'week', count(*) filter (where last_seen >= current_date - 6),
    'month', count(*) filter (where last_seen >= current_date - 29),
    'new_week', count(*) filter (where first_seen >= current_date - 6),
    'returning', count(*) filter (where days_active >= 2),
    'started', count(*) filter (where lessons >= 1),
    'avg_lessons', coalesce(round(avg(lessons), 1), 0),
    'lessons_total', coalesce(sum(lessons), 0),
    'modules_total', coalesce(sum(modules), 0),
    'tasks_total', coalesce(sum(tasks), 0),
    'reflections_total', coalesce(sum(reflections), 0),
    'by_lessons', jsonb_build_object(
      '0', count(*) filter (where lessons = 0), '1-5', count(*) filter (where lessons between 1 and 5),
      '6-15', count(*) filter (where lessons between 6 and 15), '16-30', count(*) filter (where lessons between 16 and 30),
      '31-50', count(*) filter (where lessons between 31 and 50), '51+', count(*) filter (where lessons >= 51)),
    'by_modules', (select coalesce(jsonb_object_agg(m::text, c), '{}'::jsonb) from (select modules m, count(*) c from public.usage_devices group by modules) x),
    'new_by_day', (select coalesce(jsonb_object_agg(d::text, c), '{}'::jsonb) from (select first_seen d, count(*) c from public.usage_devices where first_seen >= current_date - 29 group by first_seen) y)
  ) into r from public.usage_devices;
  return r;
end $$;
revoke all on function public.usage_summary() from public, anon;
grant execute on function public.usage_summary() to authenticated;
