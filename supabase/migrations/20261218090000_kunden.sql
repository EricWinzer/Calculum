-- PROJ-3: Kunden und Prüfverlauf der USt-IdNr. (ADR-002: jedes Konto hat seinen eigenen Datenbereich).
-- Die Datenbank prüft Längen und feste Wertelisten, die Formate prüft das Schema der App.

create table public.kunden (
  id           uuid primary key default gen_random_uuid(),
  konto_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kundenart    text not null check (kundenart in ('unternehmen', 'privatperson')),
  name         text not null check (char_length(name) between 1 and 100),
  strasse      text not null check (char_length(strasse) between 1 and 100),
  plz          text not null check (char_length(plz) between 1 and 10),
  ort          text not null check (char_length(ort) between 1 and 60),
  land         text not null check (char_length(land) = 2),
  ust_idnr     text check (char_length(ust_idnr) <= 14),
  email        text check (char_length(email) <= 254),
  angelegt_am  timestamptz not null default now(),
  geaendert_am timestamptz not null default now(),
  -- Nur Unternehmen haben eine USt-IdNr. (AC-7).
  constraint ust_idnr_nur_unternehmen check (kundenart = 'unternehmen' or ust_idnr is null),
  -- Ziel für den festen Bezug der Prüfungen: eine Prüfung gehört immer zu einem Kunden desselben Kontos.
  constraint kunden_id_konto_eindeutig unique (id, konto_id)
);

-- Die Zugriffsregeln und der Hinweis auf doppelte Nummern fragen nach Konto (und Nummer).
create index kunden_konto_ust_idnr on public.kunden (konto_id, ust_idnr);

alter table public.kunden enable row level security;

-- Rechte: Konto, Kundenart und Zeitstempel sind nicht änderbar. Das Konto setzt die Datenbank
-- beim Anlegen aus der Sitzung.
revoke all on table public.kunden from anon, authenticated;
grant select, delete on table public.kunden to authenticated;
grant insert (kundenart, name, strasse, plz, ort, land, ust_idnr, email)
  on table public.kunden to authenticated;
grant update (name, strasse, plz, ort, land, ust_idnr, email)
  on table public.kunden to authenticated;

create policy "eigene Kunden lesen"
  on public.kunden for select
  to authenticated
  using ((select auth.uid()) = konto_id);

create policy "eigene Kunden anlegen"
  on public.kunden for insert
  to authenticated
  with check ((select auth.uid()) = konto_id);

create policy "eigene Kunden aendern"
  on public.kunden for update
  to authenticated
  using ((select auth.uid()) = konto_id)
  with check ((select auth.uid()) = konto_id);

create policy "eigene Kunden loeschen"
  on public.kunden for delete
  to authenticated
  using ((select auth.uid()) = konto_id);

create function public.kunden_geaendert()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.geaendert_am := now();
  return new;
end;
$$;

revoke execute on function public.kunden_geaendert() from public, anon, authenticated;

create trigger kunden_geaendert
  before update on public.kunden
  for each row execute function public.kunden_geaendert();

-- Prüfverlauf: ein Eintrag je abgerufener Prüfung. Nutzer dürfen nur lesen und anlegen (AC-23);
-- die Einträge verschwinden nur zusammen mit ihrem Kunden (AC-24).
create table public.ustidnr_pruefungen (
  id            uuid primary key default gen_random_uuid(),
  konto_id      uuid not null default auth.uid(),
  kunde_id      uuid not null,
  ust_idnr      text not null check (char_length(ust_idnr) between 1 and 14),
  ergebnis      text not null check (ergebnis in ('gueltig', 'ungueltig', 'nicht_pruefbar')),
  grund         text check (grund in (
                  'zeitueberschreitung', 'dienst_nicht_erreichbar', 'dienst_ausgelastet',
                  'land_nicht_verfuegbar', 'land_nicht_abgedeckt', 'antwort_unerwartet')),
  abgerufen_am  timestamptz not null default now(),
  -- Ganze Sekunde des Abrufs, von der Datenbank berechnet: Je Kunde nur eine Prüfung je Sekunde (EC-2).
  abruf_sekunde bigint generated always as (
                  floor(extract(epoch from (abgerufen_am at time zone 'UTC')))::bigint) stored,
  -- Einen Grund gibt es genau bei „nicht prüfbar“.
  constraint grund_nur_bei_nicht_pruefbar check ((ergebnis = 'nicht_pruefbar') = (grund is not null)),
  -- Fester Bezug auf Konto und Kunde zugleich: Kein Eintrag für einen Kunden eines anderen Kontos.
  constraint pruefungen_kunde_konto foreign key (kunde_id, konto_id)
    references public.kunden (id, konto_id) on delete cascade,
  constraint pruefungen_je_sekunde unique (kunde_id, abruf_sekunde)
);

create index ustidnr_pruefungen_konto on public.ustidnr_pruefungen (konto_id);

alter table public.ustidnr_pruefungen enable row level security;

-- Kein update, kein delete für Nutzer. Zeitpunkt und Konto setzt die Datenbank.
revoke all on table public.ustidnr_pruefungen from anon, authenticated;
grant select on table public.ustidnr_pruefungen to authenticated;
grant insert (kunde_id, ust_idnr, ergebnis, grund) on table public.ustidnr_pruefungen to authenticated;

create policy "eigene Pruefungen lesen"
  on public.ustidnr_pruefungen for select
  to authenticated
  using ((select auth.uid()) = konto_id);

create policy "eigene Pruefungen anlegen"
  on public.ustidnr_pruefungen for insert
  to authenticated
  with check ((select auth.uid()) = konto_id);
