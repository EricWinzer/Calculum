# PROJ-2 Tasks

> Erzeugt von `/tasks` aus `spec.md` und `design.md`, freigegeben am 2026-12-17.
> `[P]` = parallel baubar: Die Dateien sind innerhalb der Ebene mit keiner anderen `[P]`-Aufgabe geteilt.
> Die Ebenen laufen **nacheinander**. Dieses Feature hat keine `[user]`-Aufgaben: Das Design verlangt keine Einstellungen im Dashboard.

## Ebene 1 — Fundament

- [x] T1 [P]  Darstellung: Regeln (`system`/`hell`/`dunkel`, `aufloesen`) und Head-Skript, mit Tests  · files: src/lib/darstellung/darstellung.rules.ts, src/lib/darstellung/darstellung.rules.test.ts, src/lib/darstellung/darstellung-skript.tsx, src/lib/darstellung/darstellung-skript.test.ts  · → AC-12, AC-13, EC-6
- [x] T2 [P]  Navigations-Regeln: drei Bereiche in fester Reihenfolge, `aktiverBereich(pfad)`, mit Test  · files: src/features/rahmen/navigation.rules.ts, src/features/rahmen/navigation.rules.test.ts  · → AC-1, AC-2
- [x] T3 [P]  Gemeinsame Bausteine: Seitenkopf, leerer Zustand, Logo in Größe „klein“, deutsche Texte der Seitenleiste  · files: src/components/rahmen/seitenkopf.tsx, src/components/rahmen/leerer-zustand.tsx, src/components/marke/logo.tsx, src/components/ui/sidebar.tsx  · → AC-3, AC-14, AC-15
- [x] T4 [P]  Hinweisleiste: Server-Komponente im eigenen Ladebereich, bei Ladefehler keine Anzeige, mit Test  · files: src/features/rahmen/firmendaten-hinweis.tsx, src/features/rahmen/firmendaten-hinweis.test.tsx  · → AC-7, AC-8, EC-2

## Ebene 2 — Bausteine und Seiten

- [x] T5 [P]  Darstellungs-Anbieter und `useDarstellung()`, mit Test (Wechsel, Speicher gesperrt, Geräteeinstellung ändert sich)  · files: src/lib/darstellung/darstellung.tsx, src/lib/darstellung/darstellung.test.tsx  · → AC-12, AC-13, EC-6
- [x] T6 [P]  Mobile Leiste mit Logo und Knopf „Navigation öffnen“  · files: src/features/rahmen/mobile-leiste.tsx  · → AC-14, AC-15
- [x] T7 [P]  Platzhalterseiten Rechnungen und Kunden: Anmeldung prüfen, Hinweisleiste, Seitenkopf, leerer Zustand, Tab-Titel  · files: src/app/(geschuetzt)/rechnungen/page.tsx, src/app/(geschuetzt)/kunden/page.tsx  · → AC-2, AC-3, AC-6, AC-7, AC-8, EC-3
- [x] T8 [P]  Firmendaten-Seite auf gemeinsamen Seitenkopf umstellen, Formular begrenzt seine Breite selbst  · files: src/app/(geschuetzt)/firmendaten/page.tsx, src/features/firmendaten/firmendaten-formular.tsx  · → AC-9
- [x] T9 [P]  Fehleranzeige im Rahmen mit „Erneut versuchen“, „Seite nicht gefunden“ ohne Rahmen (404), Startseite leitet auf `/rechnungen`  · files: src/app/(geschuetzt)/error.tsx, src/app/not-found.tsx, src/app/page.tsx  · → AC-4, AC-5, EC-4

## Ebene 3 — Verdrahtung

- [x] T10 [P]  Wurzel-Layout (Skript im `<head>`, Anbieter, unterdrückte Abweichungswarnung), Toaster folgt `useDarstellung()`, `next-themes` entfernen  · files: src/app/layout.tsx, src/components/ui/sonner.tsx, package.json, package-lock.json  · → AC-12, AC-13
- [x] T11 [P]  Kontomenü: E-Mail gekürzt, Darstellung System/Hell/Dunkel, Abmelden (gesperrt, solange es läuft; Fehler als Toast), mit Test  · files: src/features/rahmen/kontomenue.tsx, src/features/rahmen/kontomenue.test.tsx  · → AC-10, AC-11, EC-5, EC-7

## Ebene 4 — Rahmen

- [x] T12  Seitenleiste und neues geschütztes Layout mit Sprunglink; vorläufigen Rahmen ersetzen, `abmelden-knopf.tsx` löschen  · files: src/features/rahmen/seitenleiste.tsx, src/app/(geschuetzt)/layout.tsx, src/features/konto/abmelden-knopf.tsx (löschen)  · → AC-1, AC-2, AC-6, AC-14, AC-15, AC-16, EC-1

## Ebene 5 — Nachtrag (AC-17)

- [x] T13  Mobile Kopfleiste unter 768 px oben fixieren (`sticky top-0`), bleibt beim Scrollen sichtbar  · files: src/features/rahmen/mobile-leiste.tsx  · → AC-17

## Parallelisierung

- **Ebenen sind Schranken.** Eine Ebene beginnt erst, wenn die vorige integriert und gegen ihre AC-IDs geprüft ist.
- **`[P]` nur bei getrennten Dateien.** Innerhalb jeder Ebene teilt keine `[P]`-Aufgabe eine Datei mit einer anderen. T12 steht allein in seiner Ebene.
- **Abschlussprüfung durch `/build`:** Sichtprüfung bei 375, 768 und 1440 px und fehlerfreie Browserkonsole gehören zum Abschluss von `/build` und zu `/qa`, nicht zu einer eigenen Aufgabe.
- Jede `[P]`-Aufgabe läuft in einem eigenen Subagenten; die Integration, Prüfung und das Abhaken liegen allein beim Haupt-Agenten.
