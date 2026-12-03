-- Investment Guru LMS: Supabase PostgreSQL schema and RLS.
-- Apply to a fresh Supabase project. Do not disable RLS in production.

create extension if not exists pgcrypto;

create type public.profile_role as enum ('student', 'admin');
create type public.course_status as enum ('draft', 'published', 'archived');
create type public.subscription_status as enum ('pending', 'active', 'past_due', 'cancelled', 'expired');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  avatar_url text,
  role public.profile_role not null default 'student',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.courses (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text,
  thumbnail_url text,
  price numeric(12,2) not null default 0 check (price >= 0),
  is_free boolean not null default false,
  status public.course_status not null default 'draft',
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.course_modules (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  description text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique(course_id, sort_order)
);
create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.course_modules(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  description text,
  video_object_key text,
  duration_seconds integer check (duration_seconds is null or duration_seconds >= 0),
  is_preview boolean not null default false,
  sort_order integer not null default 0,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(module_id, sort_order),
  check (video_object_key is null or (video_object_key !~ '^/' and video_object_key !~ '(^|/)\.\.(/|$)'))
);
create table public.enrollments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  status text not null default 'active' check (status in ('active', 'revoked', 'completed')),
  enrolled_at timestamptz not null default now(),
  expires_at timestamptz,
  unique(user_id, course_id)
);
create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  plan_name text not null,
  status public.subscription_status not null default 'pending',
  current_period_start timestamptz,
  current_period_end timestamptz,
  provider text,
  provider_reference text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.lesson_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  watched_seconds integer not null default 0 check (watched_seconds >= 0),
  completed boolean not null default false,
  last_watched_at timestamptz not null default now(),
  unique(user_id, lesson_id)
);

create index lessons_course_id_idx on public.lessons(course_id);
create index modules_course_id_idx on public.course_modules(course_id);
create index enrollments_user_course_idx on public.enrollments(user_id, course_id);
create index subscriptions_user_status_idx on public.subscriptions(user_id, status);
create index lesson_progress_user_idx on public.lesson_progress(user_id);

create or replace function public.is_admin()
returns boolean language sql stable security definer
set search_path = public, auth
as $$
  select exists (select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin');
$$;

create or replace function public.has_course_access(target_course_id uuid)
returns boolean language sql stable security definer
set search_path = public, auth
as $$
  select public.is_admin()
    or exists (select 1 from public.courses c
      where c.id = target_course_id and c.is_free = true and c.status = 'published')
    or exists (select 1 from public.enrollments e
      where e.course_id = target_course_id and e.user_id = (select auth.uid())
        and e.status in ('active', 'completed')
        and (e.expires_at is null or e.expires_at > now()))
    or exists (select 1 from public.subscriptions s
      where s.user_id = (select auth.uid()) and s.status = 'active'
        and (s.current_period_end is null or s.current_period_end > now()));
$$;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = public
as $$
begin new.updated_at = now(); return new; end;
$$;
create trigger profiles_updated_at before update on public.profiles
for each row execute procedure public.set_updated_at();
create trigger courses_updated_at before update on public.courses
for each row execute procedure public.set_updated_at();
create trigger lessons_updated_at before update on public.lessons
for each row execute procedure public.set_updated_at();
create trigger subscriptions_updated_at before update on public.subscriptions
for each row execute procedure public.set_updated_at();

-- A browser user may edit profile fields but must never promote their own role.
create or replace function public.prevent_self_role_change()
returns trigger language plpgsql set search_path = public, auth
as $$
begin
  if new.role is distinct from old.role
     and current_user not in ('postgres', 'supabase_admin')
     and coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Profile role can only be changed by a trusted administrator';
  end if;
  return new;
end;
$$;
create trigger profiles_protect_role before update on public.profiles
for each row execute procedure public.prevent_self_role_change();

alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.course_modules enable row level security;
alter table public.lessons enable row level security;
alter table public.enrollments enable row level security;
alter table public.subscriptions enable row level security;
alter table public.lesson_progress enable row level security;

create policy "Profiles are visible to their owner and admins"
on public.profiles for select to authenticated
using (id = (select auth.uid()) or public.is_admin());
create policy "Users can update their own basic profile"
on public.profiles for update to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

create policy "Published accessible courses are visible"
on public.courses for select to anon, authenticated
using ((status = 'published' and (is_free = true or public.has_course_access(id))) or public.is_admin());
create policy "Admins manage courses"
on public.courses for all to authenticated
using (public.is_admin()) with check (public.is_admin());

create policy "Modules visible with course access"
on public.course_modules for select to anon, authenticated
using (exists (select 1 from public.courses c where c.id = course_id
  and c.status = 'published'
  and (c.is_free = true or public.has_course_access(c.id) or public.is_admin())));
create policy "Admins manage modules"
on public.course_modules for all to authenticated
using (public.is_admin()) with check (public.is_admin());

create policy "Published lessons visible only when course access or preview"
on public.lessons for select to anon, authenticated
using (published = true and exists (select 1 from public.courses c
  where c.id = course_id and c.status = 'published'
    and (is_preview = true or c.is_free = true or public.has_course_access(c.id) or public.is_admin())));
create policy "Admins manage lessons"
on public.lessons for all to authenticated
using (public.is_admin()) with check (public.is_admin());

create policy "Users read their own enrollments"
on public.enrollments for select to authenticated
using (user_id = (select auth.uid()) or public.is_admin());
create policy "Admins manage enrollments"
on public.enrollments for all to authenticated
using (public.is_admin()) with check (public.is_admin());

create policy "Users read their own subscriptions"
on public.subscriptions for select to authenticated
using (user_id = (select auth.uid()) or public.is_admin());
create policy "Admins manage subscriptions"
on public.subscriptions for all to authenticated
using (public.is_admin()) with check (public.is_admin());

create policy "Users manage their own progress for accessible lessons"
on public.lesson_progress for all to authenticated
using (user_id = (select auth.uid()) and exists (
  select 1 from public.lessons l where l.id = lesson_id and public.has_course_access(l.course_id)))
with check (user_id = (select auth.uid()) and exists (
  select 1 from public.lessons l where l.id = lesson_id and public.has_course_access(l.course_id)));

grant usage on schema public to anon, authenticated;
grant select on public.courses, public.course_modules, public.lessons to anon, authenticated;
grant insert, update, delete on public.courses, public.course_modules, public.lessons to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.enrollments, public.subscriptions to authenticated;
grant select, insert, update, delete on public.lesson_progress to authenticated;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.has_course_access(uuid) to anon, authenticated;
