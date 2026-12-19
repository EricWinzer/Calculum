-- PROJ-4: Rechnungen mit Positionen und Umsatzsteuer je Satz (ADR-002: jedes Konto hat seinen eigenen Datenbereich).
-- Erstellen ist Ausstellen: Eine Rechnung entsteht nur über die Funktion rechnung_ausstellen, in einer Transaktion,
-- und ist danach unveränderbar. Nutzer dürfen die drei Tabellen nur lesen (design.md, Entscheidung 2).

create table public.rechnungen (
  id                       uuid primary key default gen_random_uuid(),
  konto_id                 uuid not null references auth.users (id) on delete cascade,
  kunde_id                 uuid not null,
  -- Vom Formular beim Öffnen vergeben; je Konto nur einmal (EC-2, EC-3).
  absendekennung           uuid not null,

  laufnummer               integer not null check (laufnummer between 1 and 9999),
  rechnungsdatum           date not null check (rechnungsdatum between date '2000-01-01' and date '2099-12-31'),
  leistungsdatum           date not null check (leistungsdatum between date '2000-01-01' and date '2099-12-31'),
  zahlungsziel             integer not null check (zahlungsziel between 0 and 90),
  -- Berechnet, damit sie nie von den Angaben abweichen (Entscheidung 14). Format JJJJNNNN (AC-7).
  rechnungsnummer          text generated always as (
                             extract(year from rechnungsdatum)::integer::text || lpad(laufnummer::text, 4, '0')) stored,
  faellig_am               date generated always as (rechnungsdatum + zahlungsziel) stored,

  -- Feste Kopie der Firmendaten beim Ausstellen (AC-8). Längen wie in public.firmendaten.
  aussteller_firmenname    text not null check (char_length(aussteller_firmenname) between 1 and 100),
  aussteller_strasse       text not null check (char_length(aussteller_strasse) between 1 and 100),
  aussteller_plz           text not null check (char_length(aussteller_plz) between 1 and 10),
  aussteller_ort           text not null check (char_length(aussteller_ort) between 1 and 60),
  aussteller_land          text not null check (char_length(aussteller_land) = 2),
  aussteller_steuernummer  text check (char_length(aussteller_steuernummer) <= 20),
  aussteller_ust_idnr      text check (char_length(aussteller_ust_idnr) <= 14),
  aussteller_iban          text not null check (char_length(aussteller_iban) between 1 and 34),
  aussteller_bic           text check (char_length(aussteller_bic) <= 11),
  aussteller_bankname      text check (char_length(aussteller_bankname) <= 70),
  aussteller_telefon       text check (char_length(aussteller_telefon) <= 30),
  aussteller_kontakt_email text check (char_length(aussteller_kontakt_email) <= 254),
  aussteller_fusszeile     text check (char_length(aussteller_fusszeile) <= 500),

  -- Feste Kopie der Kundendaten. Nicht kopiert: Kundenart, E-Mail, Status der USt-IdNr.-Prüfung.
  empfaenger_name          text not null check (char_length(empfaenger_name) between 1 and 100),
  empfaenger_strasse       text not null check (char_length(empfaenger_strasse) between 1 and 100),
  empfaenger_plz           text not null check (char_length(empfaenger_plz) between 1 and 10),
  empfaenger_ort           text not null check (char_length(empfaenger_ort) between 1 and 60),
  empfaenger_land          text not null check (char_length(empfaenger_land) = 2),
  empfaenger_ust_idnr      text check (char_length(empfaenger_ust_idnr) <= 14),

  -- Summen rechnet die Datenbank selbst (Entscheidung 3), nie aus dem Browser übernommen.
  nettosumme               numeric(10, 2) not null check (nettosumme >= 0),
  umsatzsteuer             numeric(10, 2) not null check (umsatzsteuer >= 0),
  bruttosumme              numeric(10, 2) not null check (bruttosumme between 0 and 99999999.99),
  erstellt_am              timestamptz not null default now(),

  constraint aussteller_steuerangabe check (aussteller_steuernummer is not null or aussteller_ust_idnr is not null),
  constraint brutto_ist_netto_plus_steuer check (bruttosumme = nettosumme + umsatzsteuer),
  -- Fester Bezug auf Kunde und Konto zugleich: nie ein Kunde eines fremden Kontos (AC-12). Er verhindert das Löschen
  -- eines Kunden mit Rechnung (AC-11). Geprüft wird erst am Ende der Transaktion, damit das Löschen eines ganzen
  -- Kontos (Kunden und Rechnungen in beliebiger Reihenfolge) gelingt (Entscheidung 12).
  constraint rechnungen_kunde_konto foreign key (kunde_id, konto_id)
    references public.kunden (id, konto_id) deferrable initially deferred,
  constraint rechnungen_absendekennung_eindeutig unique (konto_id, absendekennung),
  constraint rechnungen_nummer_eindeutig unique (konto_id, rechnungsnummer),
  -- Ziel für den festen Bezug der Positionen und Steuerzeilen.
  constraint rechnungen_id_konto_eindeutig unique (id, konto_id)
);

-- Liste: neueste zuerst je Konto (Entscheidung 18). Laufnummer: höchste je Konto und Jahr.
create index rechnungen_konto_erstellt on public.rechnungen (konto_id, erstellt_am desc);
create index rechnungen_konto_datum on public.rechnungen (konto_id, rechnungsdatum);
-- Für die Prüfung des festen Bezugs beim Löschen eines Kunden.
create index rechnungen_kunde on public.rechnungen (kunde_id, konto_id);

create table public.rechnungspositionen (
  id              uuid primary key default gen_random_uuid(),
  rechnung_id     uuid not null,
  konto_id        uuid not null,
  positionsnummer integer not null check (positionsnummer between 1 and 50),
  beschreibung    text not null check (char_length(beschreibung) between 1 and 200),
  menge           numeric(8, 3) not null check (menge > 0 and menge <= 99999.999),
  einheit         text not null check (char_length(einheit) between 1 and 20),
  einzelpreis     numeric(8, 2) not null check (einzelpreis between 0 and 999999.99),
  steuersatz      integer not null check (steuersatz in (0, 7, 19)),
  -- Menge mal Einzelpreis, kaufmännisch auf den Cent gerundet (round rundet ,5 von null weg; EC-6).
  summe_netto     numeric(15, 2) generated always as (round(menge * einzelpreis, 2)) stored,
  constraint positionen_rechnung_konto foreign key (rechnung_id, konto_id)
    references public.rechnungen (id, konto_id) on delete cascade,
  constraint positionen_nummer_eindeutig unique (rechnung_id, positionsnummer)
);

create index rechnungspositionen_konto on public.rechnungspositionen (konto_id);

-- Eine Zeile je Steuersatz, der auf der Rechnung vorkommt (Entscheidung 10).
create table public.rechnungssteuern (
  rechnung_id  uuid not null,
  konto_id     uuid not null,
  steuersatz   integer not null check (steuersatz in (0, 7, 19)),
  nettobetrag  numeric(15, 2) not null check (nettobetrag >= 0),
  -- Aus der Summe des Satzes, nicht je Position; kaufmännisch auf den Cent gerundet.
  steuerbetrag numeric(15, 2) generated always as (round(nettobetrag * steuersatz / 100, 2)) stored,
  primary key (rechnung_id, steuersatz),
  constraint steuern_rechnung_konto foreign key (rechnung_id, konto_id)
    references public.rechnungen (id, konto_id) on delete cascade
);

create index rechnungssteuern_konto on public.rechnungssteuern (konto_id);

-- Zugriff: angemeldete Nutzer lesen nur ihr eigenes Konto. Anlegen, Ändern und Löschen gibt es für Nutzer
-- auf den Tabellen nicht (AC-9); geschrieben wird nur von private.rechnung_ausstellen.
alter table public.rechnungen enable row level security;
alter table public.rechnungspositionen enable row level security;
alter table public.rechnungssteuern enable row level security;

revoke all on table public.rechnungen, public.rechnungspositionen, public.rechnungssteuern from anon, authenticated;
grant select on table public.rechnungen, public.rechnungspositionen, public.rechnungssteuern to authenticated;

create policy "eigene Rechnungen lesen"
  on public.rechnungen for select
  to authenticated
  using ((select auth.uid()) = konto_id);

create policy "eigene Rechnungspositionen lesen"
  on public.rechnungspositionen for select
  to authenticated
  using ((select auth.uid()) = konto_id);

create policy "eigene Rechnungssteuern lesen"
  on public.rechnungssteuern for select
  to authenticated
  using ((select auth.uid()) = konto_id);

-- Nicht öffentliches Schema: Die Schnittstelle von Supabase erreicht es nicht (nur public ist freigegeben).
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- Stellt eine Rechnung aus, alles in einer Transaktion (Entscheidung 1). Läuft mit erhöhten Rechten und umgeht
-- damit Row Level Security: Das Konto kommt deshalb nur aus der Sitzung, nie aus der Eingabe, und Firmendaten wie
-- Kunde werden nur in diesem Konto gesucht.
-- Antwort: {ergebnis: 'erstellt' | 'bereits_vorhanden', id, rechnungsnummer} oder {ergebnis: 'abgelehnt', grund[, fehlend]}.
-- Abgelehnt wird nur vor dem ersten Schreiben; ein unerwarteter Fehler bricht die ganze Transaktion ab.
create function private.rechnung_ausstellen(
  p_kunde_id       uuid,
  p_rechnungsdatum date,
  p_leistungsdatum date,
  p_zahlungsziel   integer,
  p_positionen     jsonb,
  p_absendekennung uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_konto      uuid := auth.uid();
  v_firma      public.firmendaten%rowtype;
  v_kunde      public.kunden%rowtype;
  v_vorhanden  record;
  v_fehlend    text[];
  v_netto      numeric;
  v_steuer     numeric;
  v_laufnummer integer;
  v_id         uuid;
  v_nummer     text;
begin
  -- 1. Sitzung prüfen.
  if v_konto is null then
    return jsonb_build_object('ergebnis', 'abgelehnt', 'grund', 'nicht_angemeldet');
  end if;

  -- 2. Firmendaten-Zeile des Kontos sperren und lesen. Ab hier laufen gleichzeitige Aufträge desselben Kontos
  --    nacheinander (EC-1, EC-2, Entscheidung 7).
  select * into v_firma from public.firmendaten where konto_id = v_konto for update;

  -- 3. Dieselbe Absendekennung schon verarbeitet: die vorhandene Rechnung liefern (EC-2, EC-3).
  select id, rechnungsnummer into v_vorhanden
    from public.rechnungen
   where konto_id = v_konto and absendekennung = p_absendekennung;
  if found then
    return jsonb_build_object('ergebnis', 'bereits_vorhanden', 'id', v_vorhanden.id,
                              'rechnungsnummer', v_vorhanden.rechnungsnummer);
  end if;

  -- 4. Eingabe nochmals prüfen (die App prüft vorher; das hier fängt Aufrufe an der App vorbei).
  --    Mengen und Preise kommen als Text mit Punkt; erst nach der Formprüfung wird umgewandelt (case).
  --    Zwei Schritte: Die Positionen werden erst gelesen, wenn feststeht, dass sie eine Liste sind.
  if p_absendekennung is null
     or p_rechnungsdatum is null or p_rechnungsdatum not between date '2000-01-01' and date '2099-12-31'
     or p_leistungsdatum is null or p_leistungsdatum not between date '2000-01-01' and date '2099-12-31'
     or p_zahlungsziel is null or p_zahlungsziel not between 0 and 90
     or p_positionen is null or jsonb_typeof(p_positionen) <> 'array'
  then
    return jsonb_build_object('ergebnis', 'abgelehnt', 'grund', 'eingabe_ungueltig');
  end if;
  if jsonb_array_length(p_positionen) not between 1 and 50
     or exists (
          select 1
            from jsonb_array_elements(p_positionen) as e(wert)
           where jsonb_typeof(e.wert) <> 'object'
              or coalesce(char_length(e.wert ->> 'beschreibung'), 0) not between 1 and 200
              or btrim(coalesce(e.wert ->> 'beschreibung', '')) = ''
              or coalesce(char_length(e.wert ->> 'einheit'), 0) not between 1 and 20
              or btrim(coalesce(e.wert ->> 'einheit', '')) = ''
              or coalesce(e.wert ->> 'steuersatz', '') not in ('0', '7', '19')
              or case when coalesce(e.wert ->> 'menge', '') ~ '^[0-9]{1,5}(\.[0-9]{1,3})?$'
                      then (e.wert ->> 'menge')::numeric = 0
                      else true end
              or coalesce(e.wert ->> 'einzelpreis', '') !~ '^[0-9]{1,6}(\.[0-9]{1,2})?$'
        )
  then
    return jsonb_build_object('ergebnis', 'abgelehnt', 'grund', 'eingabe_ungueltig');
  end if;

  -- 5. Firmendaten vollständig? Dieselbe Liste wie fehlendePflichtangaben in PROJ-1 (EC-4).
  v_fehlend := array_remove(array[
    case when coalesce(v_firma.firmenname, '') = '' then 'Firmenname' end,
    case when coalesce(v_firma.strasse, '') = '' then 'Straße' end,
    case when coalesce(v_firma.plz, '') = '' then 'PLZ' end,
    case when coalesce(v_firma.ort, '') = '' then 'Ort' end,
    case when coalesce(v_firma.land, '') = '' then 'Land' end,
    case when coalesce(v_firma.steuernummer, '') = '' and coalesce(v_firma.ust_idnr, '') = ''
         then 'Steuernummer oder USt-IdNr.' end,
    case when coalesce(v_firma.iban, '') = '' then 'IBAN' end
  ], null);
  if cardinality(v_fehlend) > 0 then
    return jsonb_build_object('ergebnis', 'abgelehnt', 'grund', 'firmendaten_unvollstaendig',
                              'fehlend', to_jsonb(v_fehlend));
  end if;

  -- 6. Den Kunden nur in diesem Konto suchen und gegen gleichzeitiges Löschen sperren (AC-12, EC-4).
  select * into v_kunde
    from public.kunden
   where id = p_kunde_id and konto_id = v_konto
     for key share;
  if not found then
    return jsonb_build_object('ergebnis', 'abgelehnt', 'grund', 'kunde_nicht_gefunden');
  end if;

  -- 7. Summen: Zeilensumme je Position auf den Cent, Umsatzsteuer je Satz aus der Summe des Satzes (AC-5, EC-6).
  select coalesce(sum(s.netto), 0), coalesce(sum(round(s.netto * s.satz / 100, 2)), 0)
    into v_netto, v_steuer
    from (
      select (e.wert ->> 'steuersatz')::integer as satz,
             sum(round((e.wert ->> 'menge')::numeric * (e.wert ->> 'einzelpreis')::numeric, 2)) as netto
        from jsonb_array_elements(p_positionen) as e(wert)
       group by 1
    ) as s;
  if v_netto + v_steuer > 99999999.99 then
    return jsonb_build_object('ergebnis', 'abgelehnt', 'grund', 'summe_zu_gross');
  end if;

  -- 8. Laufnummer: höchste des Kontos im Jahr des Rechnungsdatums plus 1 (Entscheidung 6, EC-5).
  select coalesce(max(laufnummer), 0) + 1 into v_laufnummer
    from public.rechnungen
   where konto_id = v_konto
     and rechnungsdatum between make_date(extract(year from p_rechnungsdatum)::integer, 1, 1)
                            and make_date(extract(year from p_rechnungsdatum)::integer, 12, 31);
  if v_laufnummer > 9999 then
    return jsonb_build_object('ergebnis', 'abgelehnt', 'grund', 'nummernkreis_voll');
  end if;

  -- 9. Schreiben: Rechnung mit Kopie, Positionen in der eingegebenen Reihenfolge, Steuerzeilen.
  insert into public.rechnungen (
    konto_id, kunde_id, absendekennung, laufnummer, rechnungsdatum, leistungsdatum, zahlungsziel,
    aussteller_firmenname, aussteller_strasse, aussteller_plz, aussteller_ort, aussteller_land,
    aussteller_steuernummer, aussteller_ust_idnr, aussteller_iban, aussteller_bic, aussteller_bankname,
    aussteller_telefon, aussteller_kontakt_email, aussteller_fusszeile,
    empfaenger_name, empfaenger_strasse, empfaenger_plz, empfaenger_ort, empfaenger_land, empfaenger_ust_idnr,
    nettosumme, umsatzsteuer, bruttosumme
  ) values (
    v_konto, v_kunde.id, p_absendekennung, v_laufnummer, p_rechnungsdatum, p_leistungsdatum, p_zahlungsziel,
    v_firma.firmenname, v_firma.strasse, v_firma.plz, v_firma.ort, v_firma.land,
    nullif(v_firma.steuernummer, ''), nullif(v_firma.ust_idnr, ''), v_firma.iban, nullif(v_firma.bic, ''),
    nullif(v_firma.bankname, ''), nullif(v_firma.telefon, ''), nullif(v_firma.kontakt_email, ''),
    nullif(v_firma.fusszeile, ''),
    v_kunde.name, v_kunde.strasse, v_kunde.plz, v_kunde.ort, v_kunde.land, nullif(v_kunde.ust_idnr, ''),
    v_netto, v_steuer, v_netto + v_steuer
  )
  returning id, rechnungsnummer into v_id, v_nummer;

  insert into public.rechnungspositionen (
    rechnung_id, konto_id, positionsnummer, beschreibung, menge, einheit, einzelpreis, steuersatz
  )
  select v_id, v_konto, e.nr, e.wert ->> 'beschreibung', (e.wert ->> 'menge')::numeric, e.wert ->> 'einheit',
         (e.wert ->> 'einzelpreis')::numeric, (e.wert ->> 'steuersatz')::integer
    from jsonb_array_elements(p_positionen) with ordinality as e(wert, nr);

  insert into public.rechnungssteuern (rechnung_id, konto_id, steuersatz, nettobetrag)
  select v_id, v_konto, (e.wert ->> 'steuersatz')::integer,
         sum(round((e.wert ->> 'menge')::numeric * (e.wert ->> 'einzelpreis')::numeric, 2))
    from jsonb_array_elements(p_positionen) as e(wert)
   group by 3;

  return jsonb_build_object('ergebnis', 'erstellt', 'id', v_id, 'rechnungsnummer', v_nummer);
end;
$$;

revoke execute on function private.rechnung_ausstellen(uuid, date, date, integer, jsonb, uuid) from public, anon;
grant execute on function private.rechnung_ausstellen(uuid, date, date, integer, jsonb, uuid) to authenticated;

-- Schmale öffentliche Durchreiche gleichen Namens, mit den Rechten des Aufrufers: nur so erreicht die App die Funktion.
create function public.rechnung_ausstellen(
  p_kunde_id       uuid,
  p_rechnungsdatum date,
  p_leistungsdatum date,
  p_zahlungsziel   integer,
  p_positionen     jsonb,
  p_absendekennung uuid
)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select private.rechnung_ausstellen(p_kunde_id, p_rechnungsdatum, p_leistungsdatum, p_zahlungsziel,
                                     p_positionen, p_absendekennung);
$$;

revoke execute on function public.rechnung_ausstellen(uuid, date, date, integer, jsonb, uuid) from public, anon;
grant execute on function public.rechnung_ausstellen(uuid, date, date, integer, jsonb, uuid) to authenticated;
