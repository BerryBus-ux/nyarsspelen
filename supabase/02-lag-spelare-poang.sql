-- Nyårsspelen 02: lag, spelare, gemensam poängtavla och Sjoelen-lista.
-- Kör 01-dragna-kort.sql FÖRST. Klistra sedan in hela den här filen i SQL Editor och tryck Run.
-- Går att köra flera gånger. Skapar bara egna tabeller (nyarsspelen_...) och rör inget i gymappen.
-- Appen har ingen inloggning, så alla som har adressen får läsa och ändra de här tabellerna.

-- Vem som fick kortet (namn), så att de andra lagen ser vem som spelar vilken roll.
alter table public.nyarsspelen_dragna_kort add column if not exists spelare text;

-- Lagens namn.
create table if not exists public.nyarsspelen_lag (
  lag   integer primary key check (lag between 1 and 4),
  namn  text not null check (char_length(namn) between 1 and 40)
);

-- Spelarna i varje lag. Joker = de yngsta som hoppar in och ut.
create table if not exists public.nyarsspelen_spelare (
  id      bigint generated always as identity primary key,
  lag     integer not null check (lag between 1 and 4),
  namn    text    not null check (char_length(namn) between 1 and 30),
  joker   boolean not null default false,
  skapad  timestamptz not null default now(),
  unique (lag, namn)
);

-- Poäng. En rad per utdelning. "kalla" pekar ut kortet som dömdes och är unik,
-- så att två domare som trycker samtidigt inte kan ge poäng två gånger för samma kort.
create table if not exists public.nyarsspelen_poang (
  id        bigint generated always as identity primary key,
  lag       integer not null check (lag between 1 and 4),
  poang     integer not null check (poang between -50 and 50),
  spel      text    not null check (spel in ('dating', 'moord', 'bonus')),
  notering  text,
  kalla     text unique,
  skapad    timestamptz not null default now()
);

-- Sjoelen: en rad per försök. Appen visar varje spelares bästa.
create table if not exists public.nyarsspelen_sjoelen (
  id      bigint generated always as identity primary key,
  namn    text    not null check (char_length(namn) between 1 and 30),
  lag     integer check (lag between 1 and 4),
  poang   integer not null check (poang between 0 and 500),
  skapad  timestamptz not null default now()
);

alter table public.nyarsspelen_lag     enable row level security;
alter table public.nyarsspelen_spelare enable row level security;
alter table public.nyarsspelen_poang   enable row level security;
alter table public.nyarsspelen_sjoelen enable row level security;

drop policy if exists "alla far allt" on public.nyarsspelen_lag;
drop policy if exists "alla far allt" on public.nyarsspelen_spelare;
drop policy if exists "alla far allt" on public.nyarsspelen_poang;
drop policy if exists "alla far allt" on public.nyarsspelen_sjoelen;

create policy "alla far allt" on public.nyarsspelen_lag     for all to anon, authenticated using (true) with check (true);
create policy "alla far allt" on public.nyarsspelen_spelare for all to anon, authenticated using (true) with check (true);
create policy "alla far allt" on public.nyarsspelen_poang   for all to anon, authenticated using (true) with check (true);
create policy "alla far allt" on public.nyarsspelen_sjoelen for all to anon, authenticated using (true) with check (true);

grant select, insert, update, delete on public.nyarsspelen_lag     to anon, authenticated;
grant select, insert, delete         on public.nyarsspelen_spelare to anon, authenticated;
grant select, insert, delete         on public.nyarsspelen_poang   to anon, authenticated;
grant select, insert, delete         on public.nyarsspelen_sjoelen to anon, authenticated;
