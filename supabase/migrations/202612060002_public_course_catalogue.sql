-- Public catalogue metadata is readable for every published course.
-- Access to modules, lessons and video bytes remains separately protected.
drop policy if exists "Published accessible courses are visible" on public.courses;
create policy "Published course catalogue is public"
on public.courses for select to anon, authenticated
using (status = 'published' or public.is_admin());
