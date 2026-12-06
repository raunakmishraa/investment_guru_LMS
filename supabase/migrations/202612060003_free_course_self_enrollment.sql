-- Students may self-enrol only in published free courses.
create policy "Students enrol themselves in published free courses"
on public.enrollments for insert to authenticated
with check (
  user_id = (select auth.uid())
  and status = 'active'
  and exists (
    select 1 from public.courses c
    where c.id = course_id and c.status = 'published' and c.is_free = true
  )
);
