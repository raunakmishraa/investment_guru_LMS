-- Add a required, unverified contact phone number for new accounts.
-- Existing profiles remain valid and can add their number from Profile settings.

alter table public.profiles
  add column if not exists phone_number text;

alter table public.profiles
  add constraint profiles_phone_number_format_check
  check (
    phone_number is null
    or (
      length(btrim(phone_number)) between 7 and 20
      and phone_number ~ '^[0-9+() .-]+$'
    )
  );

-- The auth trigger stores the supplied phone number when a new user signs up.
-- A missing number is rejected server-side; no SMS/OTP verification is performed.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  supplied_phone text;
begin
  supplied_phone := nullif(btrim(new.raw_user_meta_data ->> 'phone_number'), '');

  if supplied_phone is null then
    raise exception 'A phone number is required to create an account';
  end if;

  insert into public.profiles (id, full_name, phone_number)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    supplied_phone
  );

  return new;
end;
$$;
