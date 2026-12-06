-- Manual payment verification workflow for the LMS.
create table if not exists public.payment_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  amount numeric(12,2) not null default 0 check (amount >= 0),
  payment_reference text,
  proof_path text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists payment_submissions_user_idx on public.payment_submissions(user_id,created_at desc);
create index if not exists payment_submissions_status_idx on public.payment_submissions(status,created_at desc);
alter table public.payment_submissions enable row level security;
grant select,insert,update on public.payment_submissions to authenticated;
create policy "Students create their own payment requests"
on public.payment_submissions for insert to authenticated
with check (user_id = (select auth.uid()) and status = 'pending' and reviewed_by is null and reviewed_at is null);
create policy "Students read their own payment requests"
on public.payment_submissions for select to authenticated
using (user_id = (select auth.uid()) or public.is_admin());
create policy "Admins review payment requests"
on public.payment_submissions for update to authenticated
using (public.is_admin()) with check (public.is_admin());

-- Create a private Storage bucket named payment-proofs in Supabase Dashboard.
-- These policies restrict uploads and reads to the owner folder; admins can read all proofs.
create policy "Students upload payment proofs to own folder"
on storage.objects for insert to authenticated
with check (bucket_id = 'payment-proofs' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Owners and admins read payment proofs"
on storage.objects for select to authenticated
using (bucket_id = 'payment-proofs' and ((storage.foldername(name))[1] = (select auth.uid())::text or public.is_admin()));
