-- Admin verification is separate from authentication; only trusted backend may set it.
alter table public.profiles add column if not exists verified_at timestamptz;
create or replace function public.protect_profile_verification() returns trigger
language plpgsql set search_path = public, auth as $$
begin
 if new.verified_at is distinct from old.verified_at and current_user not in ('postgres','supabase_admin') and coalesce(auth.role(),'') <> 'service_role' then
 raise exception 'Verification can only be changed by an administrator';
 end if;
 return new;
end; $$;
create trigger protect_profile_verification before update on public.profiles for each row execute function public.protect_profile_verification();
-- Catalogue metadata is public; lesson access remains separately protected.
drop policy if exists "Published accessible courses are visible" on public.courses;
create policy "Published catalogue visible" on public.courses for select to anon, authenticated using (status = 'published' or public.is_admin());
