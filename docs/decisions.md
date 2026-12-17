# Projektweite Entscheidungen

## ADR-001: Ein Supabase-Cloud-Projekt in Frankfurt

- **Status:** Accepted · 2026-12-17 · gilt für alle Features
- **Kontext:** Die Prüfung verlangt eine Supabase-Cloud-Instanz im Free Plan. Echte Nutzer gibt es noch nicht.
- **Entscheidung:** Entwicklung und Vorführung laufen gegen ein einziges Cloud-Projekt in `eu-central-1`.
- **Alternativen:** Zwei Cloud-Projekte (Migrationen in beide nötig); lokal mit Docker (die Cloud müsste vor der Abgabe separat befüllt werden).
- **Folgen:** Test- und Vorführdaten liegen in derselben Datenbank. Tests dürfen dort keine Daten löschen, die sie nicht selbst angelegt haben. Vor dem Produktivbetrieb ist die Entscheidung neu zu treffen (Hosting auf dem NAS).
- **Tragend:** Die Region lässt sich nachträglich nicht ändern.

## ADR-002: Jedes Konto hat einen eigenen Datenbereich

- **Status:** Accepted · 2026-12-17 · gilt für alle Features
- **Kontext:** Mehrere Nutzer melden sich an und schreiben Rechnungen.
- **Entscheidung:** Firmendaten, Kunden, Rechnungen und Rechnungsnummern gehören genau einem Konto. Row Level Security setzt das in der Datenbank durch.
- **Alternativen:** Gemeinsame Firma mit Einladungen und Rollen (deutlich mehr Aufwand für Version 1).
- **Folgen:** Einfache Zugriffsregeln; ein Prüfer kann sich selbst registrieren und sofort loslegen.
- **Tragend:** Ein späterer Wechsel zu gemeinsamen Firmen ändert das Datenmodell und erfordert eine Datenmigration.

## ADR-003: VIES als Prüfungs-Integration, ZUGFeRD-API später

- **Status:** Accepted · 2026-12-17 · gilt für die USt-IdNr.-Prüfung und die spätere E-Rechnung
- **Kontext:** Die Prüfung verlangt mindestens eine kostenlose externe Integration, die der Prüfer nachvollziehen kann.
- **Entscheidung:** Die Prüfung nutzt VIES (kostenlos, ohne Schlüssel). Die ZUGFeRD-API wird später angebunden.
- **Alternativen:** ZUGFeRD-API als Prüfungs-Integration. Abgelehnt: Sie kann bisher nur den Verbindungstest, ist nur im lokalen Netz erreichbar, und der Prüfer kann sich keinen Schlüssel erzeugen.
- **Folgen:** Ein Ausfall von VIES darf das Schreiben von Rechnungen nicht verhindern.

## ADR-004: E-Rechnung nur über die ZUGFeRD-API

- **Status:** Accepted · 2026-12-17 · gilt für Rechnung und E-Rechnung
- **Kontext:** Die E-Rechnung soll sich als Datei lokal speichern lassen.
- **Entscheidung:** Die XML nach EN 16931 erzeugt die ZUGFeRD-API; der Download kommt mit deren Anbindung. Version 1 hat nur die Druckansicht.
- **Alternativen:** Calculum erzeugt die XML selbst (doppelter Bau und doppelte Prüfung, das Rechnung-Feature würde für die Prüfung zu groß).
- **Folgen:** Die Pflichtangaben für die E-Rechnung (Anschriften, Steuernummer bzw. USt-IdNr., IBAN, Einheiten) werden von Anfang an erfasst. Summen und Steuern rechnet Calculum, nicht die API.
- **Unsicherheit:** „Rechnung erzeugen“ in der ZUGFeRD-API ist noch nicht gebaut; die genauen Pflichtfelder sind dort noch nicht festgelegt.

## ADR-005: Deutsche Fachbegriffe im Code

- **Status:** Accepted · 2026-12-17 · gilt für alle Features
- **Kontext:** Das Kit sieht englische Bezeichner im Code vor. Die ZUGFeRD-API, mit der Calculum später
  zusammenarbeitet, verwendet deutsche Fachbegriffe; die Pfade der App (`/rechnungen`, `/anmelden`)
  sind bereits deutsch.
- **Entscheidung:** Fachliche Namen in Code, Tabellen und Ordnern sind deutsch (`firmendaten`,
  `src/features/konto/`, `fehlendePflichtangaben`). Technische Begriffe von Frameworks bleiben, wie sie
  sind (`page.tsx`, `layout.tsx`, `*.actions.ts`). Kommentare auf Deutsch, Commit-Nachrichten auf Englisch.
- **Alternativen:** durchgehend englische Bezeichner (Kit-Standard).
- **Folgen:** Fachbegriffe aus Spec, Oberfläche und Code stimmen überein; Umlaute werden in Bezeichnern
  umschrieben (`ae`, `oe`, `ue`, `ss`).
