-- 0039: optional per-cohort discount price.
--
-- Set from Admin → Schedule. When present (and lower than the course
-- price) the public site shows it next to the struck-through original price
-- and checkout charges it. NULL = no discount, so existing cohorts are
-- unchanged. Additive; reverse with:
--   alter table public.course_schedule drop column discount_price;

alter table public.course_schedule
  add column if not exists discount_price numeric(10, 2)
  check (discount_price is null or discount_price >= 0);

comment on column public.course_schedule.discount_price is
  'Optional discounted price per seat for this cohort; NULL means the course price applies.';
