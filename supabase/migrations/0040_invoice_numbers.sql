-- 0040: stable invoice numbers for registrations.
--
-- Each registration (one participant booking) gets a sequential invoice_no,
-- shown as INV-000123 on the admin invoice and the participants statement.
-- Existing rows are numbered in the order they were created. Additive; to
-- reverse, remove the unique index, the column and the sequence.

create sequence if not exists public.registration_invoice_seq;

alter table public.registrations add column if not exists invoice_no bigint;

with ordered as (
  select id, row_number() over (order by created_at, id) as n
  from public.registrations
  where invoice_no is null
)
update public.registrations r
   set invoice_no = o.n
  from ordered o
 where r.id = o.id;

select setval(
  'public.registration_invoice_seq',
  coalesce((select max(invoice_no) from public.registrations), 0) + 1,
  false
);

alter table public.registrations
  alter column invoice_no set default nextval('public.registration_invoice_seq');

create unique index if not exists registrations_invoice_no_key
  on public.registrations (invoice_no);

alter table public.registrations alter column invoice_no set not null;
