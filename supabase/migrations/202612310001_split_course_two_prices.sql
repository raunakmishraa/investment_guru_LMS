-- Separate course two offerings; preserve existing enrollments and course IDs.
update public.courses set price=9999, delivery_modes=array['classroom'] where slug='ig-basic-to-advance';
update public.courses set price=7999, delivery_modes=array['online'] where slug='basic-to-advance-online';
