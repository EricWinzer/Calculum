# PROJ-3 Tasks

> Erzeugt von `/tasks` aus `spec.md` und `design.md`, freigegeben am 2026-12-18.
> `[P]` = parallel baubar: Die Dateien sind innerhalb der Ebene mit keiner anderen `[P]`-Aufgabe geteilt.
> Die Ebenen laufen **nacheinander**. Dieses Feature hat keine `[user]`-Aufgaben: Das Design verlangt keine Einstellungen im Dashboard.
> Vor `/build`: `/refine PROJ-3` (AC-1, AC-4, AC-19, AC-20, EC-10 laut Offenen Fragen der Spec), weil `spec.md` während `/build` schreibgeschützt ist. Vor `/qa`: `/refine PROJ-2` (AC-3 nennt den Kunden-Platzhalter).

## Ebene 1 — Fundament

- [ ] T1 [P]  Migration: Tabellen `kunden` und `ustidnr_pruefungen` mit Row Level Security, Spaltenrechten, Löschkette, Sekundenregel und Trigger; danach mit `supabase db push` einspielen  · files: supabase/migrations/<zeit>_kunden.sql  · → AC-6, AC-7, AC-10, AC-13, AC-14, AC-22, AC-23, AC-24, AC-25, AC-26, EC-2, EC-3, EC-5
- [ ] T2 [P]  PLZ-Regel in ein gemeinsames Modul auslagern, Firmendaten nutzen es, mit Test  · files: src/lib/formate/plz.rules.ts, src/lib/formate/plz.rules.test.ts, src/features/firmendaten/firmendaten.schema.ts  · → AC-8
- [ ] T3 [P]  Kunden-Regeln: `aktuellerStatus`, `pruefungNoetig`, Suche, Sortierung nach Name, Zeitpunkt-Anzeige, Meldungstexte je Grund, mit Test  · files: src/features/kunden/kunden.rules.ts, src/features/kunden/kunden.rules.test.ts  · → AC-1, AC-3, AC-18, AC-19, AC-20, AC-22, EC-4, EC-7, EC-8
- [ ] T4 [P]  Drosselung: Regel (10 je Minute und Konto) und Zähler im Arbeitsspeicher, mit Tests  · files: src/features/kunden/ustidnr-drosselung.rules.ts, src/features/kunden/ustidnr-drosselung.rules.test.ts, src/features/kunden/ustidnr-drosselung.ts, src/features/kunden/ustidnr-drosselung.test.ts  · → AC-21

## Ebene 2 — Eingabe und Anbindung

- [ ] T5 [P]  VIES-Integration: Abfrage mit Zeitlimit 10 Sekunden, Abbildung auf gültig, ungültig, nicht prüfbar mit Grund, mit Test (nachgebildete Antworten)  · files: src/features/kunden/vies.integration.ts, src/features/kunden/vies.integration.test.ts  · → AC-15, AC-17, AC-18, AC-19, EC-1
- [ ] T6 [P]  Kunden-Schema: Felder je Kundenart, Normalisierung, alle Fehler auf einmal, mit Test  · files: src/features/kunden/kunden.schema.ts, src/features/kunden/kunden.schema.test.ts  · → AC-6, AC-7, AC-8, AC-11, EC-9
- [ ] T7 [P]  Status-Badge mit Text (Gültig, Ungültig, Nicht prüfbar, Noch nicht geprüft, Keine)  · files: src/features/kunden/ustidnr-status.tsx  · → AC-1

## Ebene 3 — Daten und Aktionen

- [ ] T8  Datenzugriff und Server Actions: `kundeAnlegen`, `kundeAendern`, `ustIdnrPruefen`, `kundeLoeschen`, gemeinsame Prüfung (Drosselung, VIES, Verlaufseintrag), doppelte Nummer, mit Test (Supabase und VIES nachgebildet)  · files: src/features/kunden/kunden.data.ts, src/features/kunden/kunden.actions.ts, src/features/kunden/kunden.actions.test.ts  · → AC-9, AC-10, AC-12, AC-13, AC-14, AC-15, AC-16, AC-18, AC-20, AC-21, AC-24, AC-25, AC-26, EC-2, EC-3, EC-5, EC-6

## Ebene 4 — Komponenten

- [ ] T9 [P]  Kundenliste: Suchfeld, Tabelle, leerer Zustand, „Kein Kunde gefunden“, mit Test  · files: src/features/kunden/kunden-liste.tsx, src/features/kunden/kunden-liste.test.tsx  · → AC-1, AC-2, AC-3, AC-4, EC-7
- [ ] T10 [P]  Kundenformular zum Anlegen und Ändern: Kundenart-Auswahl, Feldfehler, Rückmeldung, Knopf „Speichere …“/„Prüfe …“, mit Test  · files: src/features/kunden/kunden-formular.tsx, src/features/kunden/kunden-formular.test.tsx  · → AC-6, AC-7, AC-8, AC-9, AC-10, AC-11, EC-9
- [ ] T11 [P]  Karte „USt-IdNr.“ mit „Erneut prüfen“ und Prüfverlauf-Tabelle, mit Test  · files: src/features/kunden/ustidnr-karte.tsx, src/features/kunden/pruefverlauf.tsx, src/features/kunden/ustidnr-karte.test.tsx  · → AC-15, AC-16, AC-17, AC-22, EC-8
- [ ] T12 [P]  Dialog „Kunde löschen?“ mit Meldung bei vorhandenen Rechnungen, mit Test  · files: src/features/kunden/kunde-loeschen-dialog.tsx, src/features/kunden/kunde-loeschen-dialog.test.tsx  · → AC-13, AC-14

## Ebene 5 — Seiten

- [ ] T13 [P]  Seite „Kunden“ (ersetzt den Platzhalter) mit Hinweisleiste, Seitenkopf und Ladeanzeige  · files: src/app/(geschuetzt)/kunden/page.tsx, src/app/(geschuetzt)/kunden/loading.tsx  · → AC-1, AC-2, AC-5, AC-25
- [ ] T14 [P]  Seiten „Kunde anlegen“ und „Kunde ändern“  · files: src/app/(geschuetzt)/kunden/neu/page.tsx, src/app/(geschuetzt)/kunden/[id]/bearbeiten/page.tsx  · → AC-5, AC-6, AC-7, AC-9, AC-10, AC-25, AC-26
- [ ] T15 [P]  Seite „Kunde ansehen“: Angaben, Status, Verlauf, Hinweis bei doppelter Nummer, Löschen, Ladeanzeige  · files: src/app/(geschuetzt)/kunden/[id]/page.tsx, src/app/(geschuetzt)/kunden/[id]/loading.tsx  · → AC-4, AC-5, AC-12, AC-13, AC-15, AC-16, AC-22, AC-25, AC-26, EC-8

## Parallelisierung

- **Ebenen sind Schranken.** Eine Ebene beginnt erst, wenn die vorige integriert und gegen ihre AC-IDs geprüft ist. Daten vor Aktionen vor Oberfläche.
- **`[P]` nur bei getrennten Dateien.** Innerhalb jeder Ebene teilt keine `[P]`-Aufgabe eine Datei mit einer anderen. T8 steht allein in seiner Ebene, weil Daten, Aktionen und Test eng zusammengehören.
- **Einspielen der Migration (T1)** macht der Haupt-Agent mit `supabase db push` nach der Prüfung der Datei; die Verknüpfung (`supabase link`) besteht aus PROJ-1. Vorher fragt er nach, weil das Projekt die einzige Datenbank ist (ADR-001).
- **Abschlussprüfung durch `/build`:** Sichtprüfung bei 375, 768 und 1440 px und fehlerfreie Browserkonsole gehören zum Abschluss von `/build` und zu `/qa`, nicht zu einer eigenen Aufgabe.
- Jede `[P]`-Aufgabe läuft in einem eigenen Subagenten; die Integration, Prüfung und das Abhaken liegen allein beim Haupt-Agenten.
