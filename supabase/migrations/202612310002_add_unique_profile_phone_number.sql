-- Store account phone numbers on profiles and prevent reuse across accounts.
alter table public.profiles add column if not exists phone_number text;

-- Formatting variants of the same phone number are treated as identical.
create unique index if not exists profiles_phone_number_unique
  on public.profiles (regexp_replace(phone_number, '[^0-9]', '', 'g'))
  where phone_number is not null and btrim(phone_number) <> '';

-- Save the phone number supplied at email/password sign-up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  submitted_phone text := nullif(btrim(new.raw_user_meta_data ->> 'phone_number'), '');
  normalized_phone text;
begin
  if submitted_phone is not null then
    normalized_phone := regexp_replace(submitted_phone, '[^0-9]', '', 'g');
    if exists (
      select 1 from public.profiles p
      where p.phone_number is not null
        and regexp_replace(p.phone_number, '[^0-9]', '', 'g') = normalized_phone
    ) then
      raise exception using errcode = '23505', message = 'phone number already registered';
    end if;
  end if;
  insert into public.profiles (id, full_name, phone_number)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''), submitted_phone);
  return new;
end;
$$;

notify pgrst, 'reload schema';
