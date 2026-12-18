# PROJ-4 Tasks

> Erzeugt von `/tasks` aus `spec.md` und `design.md`, freigegeben am 2026-12-18.
> `[P]` = parallel baubar: Die Dateien sind innerhalb der Ebene mit keiner anderen `[P]`-Aufgabe geteilt.
> Die Ebenen laufen **nacheinander**. Dieses Feature hat keine `[user]`-Aufgaben: Das Design verlangt keine Einstellungen im Dashboard.
> Vor `/qa`: `/refine PROJ-2` (AC-3 nennt den Rechnungen-Platzhalter) und die zwei offenen Fragen in `spec.md` (Bestätigungsdialog, Listenlogik) klären.

## Ebene 1 — Fundament

- [x] T1 [P]  Migration: Tabellen `rechnungen`, `rechnungspositionen` und `rechnungssteuern` mit Row Level Security (nur Lesen), Spaltenrechten, Wertlisten, Grenzen, berechneten Spalten (Rechnungsnummer, Fällig am, Zeilensumme) und festem Bezug auf den Kunden (Prüfung am Transaktionsende); Schema `private` mit der Funktion `rechnung_ausstellen` (erhöhte Rechte, Sperre der Firmendaten-Zeile, Absendekennung, Kopie, Summen, Laufnummer) und öffentlicher Durchreiche; danach mit `supabase db push` einspielen und die Prüfpunkte (a) bis (d) aus `design.md` → Offene Fragen belegen  · files: supabase/migrations/<zeit>_rechnungen.sql  · → AC-5, AC-7, AC-8, AC-9, AC-10, AC-11, AC-12, EC-1, EC-2, EC-3, EC-4, EC-5, EC-6, EC-7
- [x] T2 [P]  Rechenregeln und Typen der geladenen Rechnung: Zahlen mit Komma lesen (Menge in Tausendsteln, Preis in Cent), `zeilensumme`, `summenBerechnen` (Netto, Steuer je Satz aus der Summe, Brutto), Grenzprüfung, `faelligAm`, Anzeigeformate (Euro, Menge, Datum), `heuteInBerlin`, Meldungstexte je Fehlercode, mit Test (Rechenvektoren aus `design.md`)  · files: src/features/rechnungen/rechnung.rules.ts, src/features/rechnungen/rechnung.rules.test.ts  · → AC-3, AC-4, AC-5, AC-10, EC-6, EC-7

## Ebene 2 — Bausteine

- [ ] T3 [P]  Schema der Formulareingabe: Kunde, Rechnungsdatum, Leistungsdatum, Zahlungsziel 0 bis 90, 1 bis 50 Positionen mit allen Feldgrenzen, Normalisierung, alle Fehler auf einmal, mit Test  · files: src/features/rechnungen/rechnung.schema.ts, src/features/rechnungen/rechnung.schema.test.ts  · → AC-3, AC-4, AC-6, EC-7
- [ ] T4 [P]  Rechnungsdokument (weißes Blatt): Rechnungssteller, Empfänger ohne leere USt-IdNr.-Zeile, Kopfangaben, Positionstabelle, Summen je Satz, Bankverbindung, Fußzeile, Umbruch langer Texte, mit Test  · files: src/features/rechnungen/rechnung-dokument.tsx, src/features/rechnungen/rechnung-dokument.test.tsx  · → AC-8, AC-10, EC-8, EC-9
- [ ] T5 [P]  Karte „Das fehlt noch“ mit Links zu den Firmendaten und zum Anlegen eines Kunden, mit Test  · files: src/features/rechnungen/voraussetzungen.tsx, src/features/rechnungen/voraussetzungen.test.tsx  · → AC-2
- [ ] T6 [P]  Karte „Summen“ aus den eingegebenen Positionen, mit Meldung bei zu großer Bruttosumme, mit Test  · files: src/features/rechnungen/summen-vorschau.tsx, src/features/rechnungen/summen-vorschau.test.tsx  · → AC-5, EC-7
- [ ] T7 [P]  Rechnungsliste: Tabelle mit Nummer, Kunde (gekürzt), Datum, Brutto, Hinweis bei mehr als 500, leerer Zustand, mit Test  · files: src/features/rechnungen/rechnungen-liste.tsx, src/features/rechnungen/rechnungen-liste.test.tsx  · → AC-1, EC-8
- [ ] T8 [P]  Druck-Leiste: „Zurück zur Rechnung“ und „Drucken“, am Papier ausgeblendet, mit Test  · files: src/features/rechnungen/druck-leiste.tsx, src/features/rechnungen/druck-leiste.test.tsx  · → AC-10

## Ebene 3 — Daten, Aktion und Positionen

- [ ] T9 [P]  Datenzugriff und Server Action `rechnungErstellen`: Liste, Laden, Kunden für die Auswahl, Aufruf der Datenbankfunktion mit Mengen und Preisen als Text, Übersetzung der Antwort in Ergebnisobjekte, Grenzprüfung, Weiterleitung bei fehlender Anmeldung, mit Tests (Supabase nachgebildet)  · files: src/features/rechnungen/rechnungen.data.ts, src/features/rechnungen/rechnungen.data.test.ts, src/features/rechnungen/rechnungen.actions.ts, src/features/rechnungen/rechnungen.actions.test.ts  · → AC-1, AC-6, AC-7, AC-8, AC-12, EC-2, EC-3, EC-4, EC-7
- [ ] T10 [P]  Positionen-Editor: Feldliste mit Beschreibung, Menge, Einheit, Einzelpreis, Steuersatz, Summe je Position, „Position hinzufügen“ (höchstens 50) und „Entfernen“ (mindestens 1), mit Test  · files: src/features/rechnungen/positionen-editor.tsx, src/features/rechnungen/positionen-editor.test.tsx  · → AC-4, AC-5, EC-6

## Ebene 4 — Formular und Seiten

- [ ] T11 [P]  Formular, Bestätigungsdialog und Seite „Rechnung schreiben“: Vorbelegungen, Leistungsdatum folgt dem Rechnungsdatum, Absendekennung beim Öffnen, Feldfehler, Summen beim Tippen, gesperrte Knöpfe während der Anfrage, „Erneut versuchen“ mit Eingaben, Hinweis und Weiterleitung auf die Rechnung; die Seite entscheidet zwischen Formular und „Das fehlt noch“, mit Test  · files: src/features/rechnungen/rechnung-formular.tsx, src/features/rechnungen/rechnung-erstellen-dialog.tsx, src/features/rechnungen/rechnung-formular.test.tsx, src/app/(geschuetzt)/rechnungen/neu/page.tsx  · → AC-2, AC-3, AC-6, AC-7, EC-2, EC-3, EC-4, EC-7
- [ ] T12 [P]  Seite „Rechnungen“ (ersetzt den Platzhalter) mit Hinweisleiste, Seitenkopf und Ladeanzeige  · files: src/app/(geschuetzt)/rechnungen/page.tsx, src/app/(geschuetzt)/rechnungen/loading.tsx  · → AC-1
- [ ] T13 [P]  Seite „Rechnung ansehen“ mit Hinweisleiste, Seitenkopf, Aktion „Drucken“, Dokument und Ladeanzeige, ohne „Bearbeiten“ und „Löschen“; fremde Rechnung zeigt „Seite nicht gefunden“  · files: src/app/(geschuetzt)/rechnungen/[id]/page.tsx, src/app/(geschuetzt)/rechnungen/[id]/loading.tsx  · → AC-8, AC-9, AC-10, AC-12, EC-8, EC-9
- [ ] T14 [P]  Druckansicht ohne Rahmen: Layout mit Anmeldeprüfung und A4-Stil, Seite mit Druck-Leiste und Dokument; fremde Rechnung zeigt „Seite nicht gefunden“  · files: src/app/(druck)/layout.tsx, src/app/(druck)/rechnungen/[id]/druck/page.tsx  · → AC-10, AC-12, EC-8

## Parallelisierung

- **Ebenen sind Schranken.** Eine Ebene beginnt erst, wenn die vorige integriert und gegen ihre AC-IDs geprüft ist. Daten und Regeln vor Bausteinen, Bausteine vor Formular und Seiten.
- **`[P]` nur bei getrennten Dateien.** Innerhalb jeder Ebene teilt keine `[P]`-Aufgabe eine Datei mit einer anderen. T9 bündelt Datenzugriff, Action und beide Tests (vier Dateien, ein Anliegen: die Serverseite).
- **Einspielen der Migration (T1)** macht der Haupt-Agent mit `supabase db push` nach der Prüfung der Datei; die Verknüpfung (`supabase link`) besteht aus PROJ-1. Vorher fragt er nach, weil das Projekt die einzige Datenbank ist (ADR-001). Die Prüfpunkte (a) bis (d) aus `design.md` belegt er ohne bleibende Daten (zum Beispiel in einer Transaktion mit Rücknahme). Die Ergebnisse kommen in die Umsetzungshinweise von `design.md`.
- **Abschlussprüfung durch `/build`:** Sichtprüfung bei 375, 768 und 1440 px und fehlerfreie Browserkonsole gehören zum Abschluss von `/build` und zu `/qa`, nicht zu einer eigenen Aufgabe. Der Seitenumbruch der Druckvorschau (50 Positionen) und der Umbruch langer Texte lassen sich nur im Browser prüfen (`/qa`).
- Jede `[P]`-Aufgabe läuft in einem eigenen Subagenten; die Integration, Prüfung und das Abhaken liegen allein beim Haupt-Agenten.
