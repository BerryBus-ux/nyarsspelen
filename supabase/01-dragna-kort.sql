-- Nyårsspelen 01: delade dragna kort. Körs i samma Supabase-projekt som gymappen.
-- Skapar bara en egen tabell (nyarsspelen_dragna_kort) och rör inga av gymappens tabeller.
-- Klistra in hela filen i SQL Editor i Supabase och tryck Run. Går att köra flera gånger.
--
-- Varje rad är ett kort som ett lag har dragit. Regeln "unique" gör att samma kort
-- aldrig kan dras två gånger, oavsett vilken telefon som drar.
-- Appen har ingen inloggning, så alla som har adressen får läsa, lägga till och ta bort rader.

create table if not exists public.nyarsspelen_dragna_kort (
  id      bigint generated always as identity primary key,
  spel    text        not null check (spel in ('dating', 'moord')),
  niva    text        not null check (niva in ('latt', 'mellan', 'svar', 'extra')),
  kort    integer     not null check (kort >= 0),
  lag     integer     not null check (lag between 1 and 4),
  skapad  timestamptz not null default now(),
  unique (spel, niva, kort)
);

create index if not exists nyarsspelen_dragna_kort_skapad_idx on public.nyarsspelen_dragna_kort (skapad desc);

alter table public.nyarsspelen_dragna_kort enable row level security;

drop policy if exists "alla far lasa"     on public.nyarsspelen_dragna_kort;
drop policy if exists "alla far dra kort" on public.nyarsspelen_dragna_kort;
drop policy if exists "alla far blanda om" on public.nyarsspelen_dragna_kort;

create policy "alla far lasa"      on public.nyarsspelen_dragna_kort for select to anon, authenticated using (true);
create policy "alla far dra kort"  on public.nyarsspelen_dragna_kort for insert to anon, authenticated with check (true);
create policy "alla far blanda om" on public.nyarsspelen_dragna_kort for delete to anon, authenticated using (true);

grant select, insert, delete on public.nyarsspelen_dragna_kort to anon, authenticated;
