-- PROJ-1: Firmendaten, eine Zeile je Konto (ADR-002).
-- Die Datenbank prüft nur die Höchstlängen, die Formate prüft das Schema der App.

create table public.firmendaten (
  konto_id      uuid primary key references auth.users (id) on delete cascade,
  firmenname    text check (char_length(firmenname) <= 100),
  strasse       text check (char_length(strasse) <= 100),
  plz           text check (char_length(plz) <= 10),
  ort           text check (char_length(ort) <= 60),
  land          text check (char_length(land) <= 2),
  steuernummer  text check (char_length(steuernummer) <= 20),
  ust_idnr      text check (char_length(ust_idnr) <= 14),
  iban          text check (char_length(iban) <= 34),
  bic           text check (char_length(bic) <= 11),
  bankname      text check (char_length(bankname) <= 70),
  telefon       text check (char_length(telefon) <= 30),
  kontakt_email text check (char_length(kontakt_email) <= 254),
  fusszeile     text check (char_length(fusszeile) <= 500),
  angelegt_am   timestamptz not null default now(),
  geaendert_am  timestamptz not null default now()
);

alter table public.firmendaten enable row level security;

-- Rechte: Angemeldete lesen und ändern, sonst nichts. Konto-Zuordnung und Zeitstempel
-- sind nicht änderbar; Anlegen macht der Trigger, Löschen geschieht mit dem Konto.
revoke all on table public.firmendaten from anon, authenticated;
grant select on table public.firmendaten to authenticated;
grant update (
  firmenname, strasse, plz, ort, land, steuernummer, ust_idnr,
  iban, bic, bankname, telefon, kontakt_email, fusszeile
) on table public.firmendaten to authenticated;

create policy "eigene Firmendaten lesen"
  on public.firmendaten for select
  to authenticated
  using ((select auth.uid()) = konto_id);

create policy "eigene Firmendaten aendern"
  on public.firmendaten for update
  to authenticated
  using ((select auth.uid()) = konto_id)
  with check ((select auth.uid()) = konto_id);

create function public.firmendaten_geaendert()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.geaendert_am := now();
  return new;
end;
$$;

create trigger firmendaten_geaendert
  before update on public.firmendaten
  for each row execute function public.firmendaten_geaendert();

-- Bei der Registrierung entsteht die leere Zeile in derselben Transaktion wie das Konto (AC-1).
create function public.konto_angelegt()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.firmendaten (konto_id) values (new.id);
  return new;
end;
$$;

revoke execute on function public.konto_angelegt() from public, anon, authenticated;
revoke execute on function public.firmendaten_geaendert() from public, anon, authenticated;

create trigger konto_angelegt
  after insert on auth.users
  for each row execute function public.konto_angelegt();

-- Konten, die schon vor dieser Migration bestanden, bekommen ihre Zeile nachträglich.
insert into public.firmendaten (konto_id)
select id from auth.users
on conflict (konto_id) do nothing;
