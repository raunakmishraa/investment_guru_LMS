-- Preserve the physical course and its existing enrollments.
update public.courses o set full_description=p.full_description, features=p.features,
 key_features=p.key_features, course_number=p.course_number, level=p.level
from public.courses p where o.slug='basic-to-advance-online' and p.slug='ig-basic-to-advance';
create or replace function public.check_payment_request() returns trigger
language plpgsql security definer set search_path=public,auth as $$
declare c public.courses;
begin
 select * into c from public.courses where id=new.course_id;
 if not found or c.status <> 'published' or c.availability_status <> 'available' or c.is_free or new.amount <> c.price then
 raise exception 'Course payment is not currently available or amount is incorrect';
 end if;
 if not exists(select 1 from public.profiles where id=new.user_id and nullif(trim(phone_number),'') is not null) then
 raise exception 'Add a phone number to your profile before payment';
 end if;
 return new;
end; $$;
create trigger check_payment_request before insert on public.payment_submissions for each row execute function public.check_payment_request();
