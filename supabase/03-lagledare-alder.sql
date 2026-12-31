-- Nyårsspelen 03: lagledare och ålder på spelarna (behövs för "Slumpa lag").
-- Kör 01 och 02 först. Klistra sedan in hela filen i SQL Editor och tryck Run. Går att köra flera gånger.

alter table public.nyarsspelen_spelare add column if not exists ledare boolean not null default false;
alter table public.nyarsspelen_spelare add column if not exists alder  integer check (alder between 0 and 120);
