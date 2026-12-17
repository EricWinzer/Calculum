# Product Requirements Document: Calculum

## Vision
Calculum ist eine schlanke Web-App zum Schreiben von Rechnungen. Kleine Dienstleister erfassen Kunden und Positionen, die App rechnet Summen und Umsatzsteuer, prüft USt-IdNr. und gibt die Rechnung als Druckansicht aus. Später erzeugt sie über die ZUGFeRD-API E-Rechnungen.

## Zielgruppe
- **Selbstständige und kleine Büros** (zuerst ARIES Büroservice): wollen schnell korrekte Rechnungen schreiben, ohne eine große Buchhaltungssoftware.
- **Prüfer des Praxisprojekts:** registriert sich selbst und probiert die Features aus.

## Kernfunktionen
Version 1 kann: Registrierung und Anmeldung mit eigenem Datenbereich je Konto, Rechnungen schreiben mit Liste und Druckansicht, USt-IdNr.-Prüfung über VIES. E-Rechnung und ZUGFeRD-API kommen später. Die Feature-Liste steht in `features/INDEX.md`.

## Erfolgskriterien
- Ein neuer Nutzer schreibt ohne Anleitung in unter 5 Minuten seine erste Rechnung.
- Summen und Umsatzsteuer sind auf den Cent korrekt.
- Kein Nutzer kann Daten eines anderen sehen.
- Das Praxisprojekt wird bestanden.

## Rahmenbedingungen
- Next.js, TypeScript, Supabase Cloud (Free Plan)
- Environment strategy: single
- Data region: eu-central-1 (Frankfurt)
- Qualitätsstufe `prototype`: keine echten Kundendaten. Vor dem Produktivbetrieb hochstufen (`/init quality`) und Datenschutz und Produkthaftung klären.
- **Echte Anmeldung mit Supabase und Row Level Security ist Pflicht.** Sie wird trotz Prototype nicht durch einen Test-Benutzerwechsel ersetzt.
- Prüfungsvorgaben aus `docs/vorgabe.md`: voller Workflow je Feature, öffentliches GitHub-Repo ohne Secrets, kein Deployment nötig
- Hosting später: NAS, zuerst nur im lokalen Netz
- Design system: see `docs/design-system.md`
- Projektweite Entscheidungen: `docs/decisions.md`
- Team: eine Person mit Claude Code. Termin: offen.

## Betriebsbedingungen und Annahmen

**Bestätigte Rahmenbedingungen**
- Supabase Free pausiert nach etwa einer Woche ohne Nutzung: vor der Prüfung aufwecken.
- Der eingebaute Mailversand von Supabase ist stark begrenzt.

**Annahmen**

| Annahme | Quelle | Neu prüfen, wenn |
|---|---|---|
| Wenige Nutzer, unter 100 Rechnungen pro Monat | Vorschlag in `/init`, von Eric freigegeben | die App produktiv genutzt wird |
| VIES ist zeitweise nicht erreichbar; Rechnungen lassen sich trotzdem schreiben | Vorschlag in `/init`, von Eric freigegeben | VIES-Ausfälle die Arbeit behindern |

## Nicht-Ziele in Version 1
- E-Rechnung (XML, ZUGFeRD-PDF) und Anbindung der ZUGFeRD-API
- Gemeinsame Firmen, Einladungen und Rollen
- Storno, Gutschriften, Angebote, Mahnungen, Zahlungsabgleich
- Reverse Charge, Fremdwährungen, Kleinunternehmer-Regelung
- E-Mail-Versand von Rechnungen
- GoBD-konforme Archivierung
