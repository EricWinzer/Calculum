# PROJ-4: Rechnung schreiben

## Abhängigkeiten
- Benötigt: PROJ-1 (Benutzerkonto & Login) – Anmeldung, Datenbereich je Konto, Firmendaten des Rechnungsstellers (Pflichtangaben, IBAN)
- Benötigt: PROJ-2 (App-Rahmen & Navigation) – Bereich „Rechnungen“, Hinweisleiste, Seitenmuster
- Benötigt: PROJ-3 (Kunden & USt-IdNr.-Prüfung) – jede Rechnung geht an einen Kunden dieses Kontos; PROJ-3 AC-14 (Kunde mit Rechnung nicht löschbar) wird mit dieser Funktion prüfbar
- Grundlage: ADR-002 (eigener Datenbereich je Konto), ADR-005 (deutsche Fachbegriffe im Code)

## User Stories
- Als Nutzer möchte ich für einen meiner Kunden eine Rechnung mit mehreren Positionen schreiben, um meine Leistung abzurechnen.
- Als Nutzer möchte ich, dass die App Zeilensummen, Nettosumme, Umsatzsteuer je Steuersatz und Bruttosumme auf den Cent genau rechnet, damit ich nicht selbst rechnen muss und keine Fehler auf der Rechnung stehen.
- Als Nutzer möchte ich, dass jede Rechnung automatisch die nächste fortlaufende Nummer bekommt, damit meine Nummern lückenlos und eindeutig sind.
- Als Nutzer möchte ich alle meine Rechnungen in einer Liste sehen, um den Überblick zu behalten.
- Als Nutzer möchte ich eine Rechnung als Druckansicht öffnen und drucken (oder als PDF speichern), um sie meinem Kunden zu schicken.
- Als Nutzer möchte ich, dass eine erstellte Rechnung unverändert bleibt, auch wenn ich später Kunden- oder Firmendaten ändere, damit alte Rechnungen stimmen.

## Nicht enthalten
- Entwurfsstatus: Eine Rechnung wird beim Erstellen sofort ausgestellt (Nummer, danach fest); Entwürfe und das Speichern „zwischendurch“ gibt es nicht
- Ändern oder Löschen einer erstellten Rechnung; Storno, Gutschrift und Korrektur (später)
- E-Rechnung (XML, ZUGFeRD-PDF) und die ZUGFeRD-API (PRD, „Nicht-Ziele in Version 1“)
- E-Mail-Versand, Zahlungseingang, Mahnungen, Angebote
- Reverse Charge, Kleinunternehmer-Regelung, Fremdwährungen (PRD); negative Mengen und Preise
- Rabatte, Artikelstamm, Vorlagen, Rechnung duplizieren
- Suche, Filter, Sortierung und seitenweise Anzeige der Rechnungsliste
- Einstellbares Nummernformat; Hinweistext zu steuerfreien Leistungen
- GoBD-konforme Archivierung (PRD)

## Akzeptanzkriterien

- [ ] **AC-1** — Angenommen der Nutzer ist angemeldet, wenn er „Rechnungen“ öffnet, dann sieht er seine Rechnungen mit der zuletzt geschriebenen zuerst (nach Erstellzeitpunkt, nicht nach Rechnungsdatum), je Zeile Rechnungsnummer, Kundenname, Rechnungsdatum und Bruttobetrag, mit Link zur Rechnung und dem Knopf „Rechnung schreiben“; hat er mehr als 500, sieht er die neuesten 500 mit dem Hinweis „Es werden die neuesten 500 Rechnungen angezeigt.“; hat er noch keine, sieht er stattdessen einen Hinweis mit demselben Knopf.
- [ ] **AC-2** — Angenommen die Firmendaten sind unvollständig oder der Nutzer hat noch keinen Kunden, wenn er „Rechnung schreiben“ öffnet, dann kann er keine Rechnung erstellen und sieht, was fehlt, mit Link zu den Firmendaten bzw. zum Anlegen eines Kunden.
- [ ] **AC-3** — Angenommen die Voraussetzungen aus AC-2 sind erfüllt, wenn der Nutzer das Formular öffnet, dann wählt er einen seiner Kunden (Pflicht) und gibt Rechnungsdatum (vorbelegt mit heute), Leistungsdatum (vorbelegt mit dem Rechnungsdatum) und Zahlungsziel in Tagen von 0 bis 90 (vorbelegt mit 14) an.
- [ ] **AC-4** — Angenommen das Formular ist offen, wenn der Nutzer Positionen eingibt, dann hat jede Position Beschreibung (Pflicht, bis 200 Zeichen), Menge (größer 0, bis zu drei Nachkommastellen), Einheit (Pflicht, Freitext bis 20 Zeichen, vorbelegt mit „Stück“), Einzelpreis netto (0 oder mehr, in Euro und Cent) und Umsatzsteuersatz (19 %, 7 % oder 0 %, vorbelegt mit 19 %); er kann Positionen hinzufügen und entfernen, mindestens eine und höchstens 50 bleiben.
- [ ] **AC-5** — Angenommen Positionen sind eingegeben, wenn sich ein Wert ändert, dann zeigt das Formular sofort je Position die Nettosumme (Menge mal Einzelpreis, auf Cent kaufmännisch gerundet), die Nettosumme der Rechnung, die Umsatzsteuer je Steuersatz (Summe der Positionssummen dieses Satzes mal Satz, auf Cent kaufmännisch gerundet) und die Bruttosumme als Nettosumme plus Umsatzsteuer.
- [ ] **AC-6** — Angenommen ein Pflichtfeld fehlt oder ein Wert ist ungültig, wenn der Nutzer „Rechnung erstellen“ wählt, dann erscheint kein Bestätigungsdialog, es wird nichts gespeichert, jedes betroffene Feld ist markiert, und die Eingaben bleiben stehen.
- [ ] **AC-7** — Angenommen alle Angaben sind gültig und die Firmendaten vollständig, wenn der Nutzer „Rechnung erstellen“ wählt und im Dialog „Rechnung erstellen?“ (Kunde, Bruttosumme, Hinweis „Danach lässt sich die Rechnung nicht mehr ändern oder löschen.“) bestätigt, dann ist die Rechnung gespeichert mit der nächsten Rechnungsnummer des Kontos im Format JJJJNNNN (Jahr des Rechnungsdatums, vierstellige laufende Nummer, je Konto und Jahr ab 0001 lückenlos, zum Beispiel 20260001), der Server hat alle Summen selbst neu berechnet, und der Nutzer landet auf der Seite der Rechnung.
- [ ] **AC-8** — Angenommen eine Rechnung wurde erstellt, wenn der Nutzer danach Firmendaten oder die Daten des Kunden ändert, dann zeigt die Rechnung weiter die Angaben von damals (Rechnungssteller mit Bankverbindung und Fußzeile, Kunde mit Name, Anschrift und USt-IdNr.).
- [ ] **AC-9** — Angenommen eine Rechnung ist erstellt, wenn der Nutzer sie öffnet, dann gibt es weder „Bearbeiten“ noch „Löschen“, und ein Versuch, sie über die Adresse oder die Datenbank zu ändern oder zu löschen, wird abgewiesen.
- [ ] **AC-10** — Angenommen der Nutzer öffnet eine Rechnung, wenn er „Drucken“ wählt, dann enthält die Druckansicht ohne Navigation und Hinweisleiste Rechnungssteller, Empfänger, Rechnungsnummer, Rechnungs- und Leistungsdatum, Fälligkeitsdatum, die Positionstabelle, Nettosumme, Umsatzsteuer je Satz, Bruttosumme, Bankverbindung und Fußzeile und passt auf DIN A4.
- [ ] **AC-11** — Angenommen auf einen Kunden verweist mindestens eine Rechnung, wenn der Nutzer ihn löschen will, dann ist das Löschen gesperrt, er sieht den Grund, und Bearbeiten bleibt möglich (PROJ-3 AC-14, hier erstmals prüfbar).
- [ ] **AC-12** — Angenommen es gibt Rechnungen und Kunden anderer Konten, wenn der Nutzer eine fremde Rechnung über ihre Adresse aufruft oder einen fremden Kunden für seine Rechnung angibt, dann sieht er „Seite nicht gefunden“ bzw. wird der Kunde nicht angenommen; Row Level Security setzt das in der Datenbank durch.

## Randfälle
- **EC-1** — Angenommen zwei Rechnungen desselben Kontos werden im selben Moment erstellt, wenn beide gespeichert werden, dann haben sie verschiedene aufeinanderfolgende Nummern: keine doppelte, keine Lücke.
- **EC-2** — Angenommen der Nutzer klickt zweimal schnell auf „Rechnung erstellen“ oder sendet erneut ab, wenn die erste Anfrage noch läuft, dann entsteht genau eine Rechnung.
- **EC-3** — Angenommen das Speichern scheitert (Dienst nicht erreichbar, Antwort verloren), wenn die Rechnung nicht entstanden ist, dann sieht der Nutzer eine Meldung mit „Erneut versuchen“, die Eingaben bleiben stehen, und es wird keine Nummer verbraucht.
- **EC-4** — Angenommen der Kunde wird in einem anderen Tab gelöscht oder die Firmendaten werden unvollständig, bevor der Nutzer absendet, wenn er „Rechnung erstellen“ wählt, dann wird nichts gespeichert und er sieht den Grund.
- **EC-5** — Angenommen das Rechnungsdatum liegt in einem anderen Jahr als heute, wenn die Rechnung erstellt wird, dann richtet sich die Nummer nach dem Jahr des Rechnungsdatums und zählt in der Reihe dieses Jahres weiter.
- **EC-6** — Angenommen eine Zeilensumme ergibt mehr als zwei Nachkommastellen (zum Beispiel Menge 0,5 mal 0,01 Euro), wenn gerechnet wird, dann wird kaufmännisch auf den Cent gerundet (0,005 wird 0,01), und die Summen auf der Rechnung stimmen auf den Cent mit den Zeilen überein.
- **EC-7** — Angenommen ein Betrag oder eine Menge liegt über der Grenze (Einzelpreis über 999.999,99 Euro, Menge über 99.999,999, Bruttosumme über 99.999.999,99 Euro), wenn der Nutzer erstellen will, dann wird die Eingabe abgelehnt und das betroffene Feld markiert.
- **EC-8** — Angenommen Beschreibung, Kundenname oder Anschrift sind sehr lang und ohne Leerzeichen, wenn die Rechnung angezeigt, gedruckt oder in der Liste gezeigt wird, dann bricht der Text um bzw. wird gekürzt und sprengt weder Tabelle noch Seite.
- **EC-9** — Angenommen der Kunde ist eine Privatperson ohne USt-IdNr., wenn die Rechnung angezeigt wird, dann steht keine leere USt-IdNr.-Zeile auf der Rechnung.

## Technische Anforderungen
- Quality scenarios: Summen auf den Cent korrekt (AC-5, AC-7, EC-6; PRD-Erfolgskriterium); lückenlose Nummern bei gleichzeitigem Erstellen (EC-1), bei Doppelklick (EC-2) und bei Ausfall (EC-3); Annahme: unter 100 Rechnungen im Monat, also eine einzelne Liste ohne Seitenwechsel.
- Qualitätsstufe `prototype`: keine echten Kundendaten, daher kein Datenschutz-Check (`/dsgvo` fällig, wenn `/init` die Stufe anhebt).

## Offene Fragen
- [ ] Muss eine Rechnung mit 0 % Umsatzsteuer einen Hinweis auf den Grund tragen (zum Beispiel Paragraf 4 UStG)? Das klärt ein Steuerberater, die Spec nennt keinen Text.
- [ ] Soll das Rechnungsdatum später auf „nicht vor dem letzten Rechnungsdatum“ begrenzt werden, damit Nummer und Datum gleich geordnet sind? Vorerst frei wählbar (EC-5).
- [x] Aus `/architecture`: Das Seitenmuster (`docs/app-shell.md`) verlangt vor dem Ausstellen einen Bestätigungsdialog („Danach lässt sich die Rechnung nicht mehr ändern oder löschen“). AC-6 und AC-7 sprechen von einem Schritt. Soll AC-7 den Dialog nennen („nach Bestätigung“), oder soll direkt erstellt werden? Das Design plant den Dialog. Klärung per `/refine PROJ-4`. → Dialog bleibt, AC-6 und AC-7 angepasst (2026-12-19)
- [x] Aus `/architecture`: AC-1 sagt „neueste zuerst“ und „ohne seitenweise Anzeige“. Das Design sortiert nach Erstellzeitpunkt und lädt höchstens 500 Rechnungen mit einem Hinweis, wenn es mehr gibt (Supabase schneidet ab 1000 Zeilen still ab). Ist das so gewollt, oder gilt das Rechnungsdatum bzw. die Nummer als Maß für „neueste“? Klärung per `/refine PROJ-4`. → So gebaut belassen, AC-1 präzisiert (2026-12-19)

## Entscheidungsprotokoll

### Produktentscheidungen
| Entscheidung | Begründung | Datum |
|--------------|------------|-------|
| Speichern ist Ausstellen: Nummer sofort, danach fest, kein Entwurf | Hält die Spec klein (Vorgabe: 8 bis 12 AC) und die Nummern lückenlos; ein Tippfehler braucht später Storno (Entscheidung des Nutzers) | 2026-12-18 |
| Nummernformat JJJJNNNN, zum Beispiel 20260001, ohne Sonderzeichen; Zähler je Konto und Jahr | Wunsch des Nutzers; Jahr aus dem Rechnungsdatum | 2026-12-18 |
| Steuersätze 19 %, 7 % und 0 %, Vorbelegung 19 % | Deckt Regelfall, ermäßigten Satz und Steuerfreies; Reverse Charge und Kleinunternehmer sind laut PRD ausgeschlossen | 2026-12-18 |
| Rechnungsdatum, Leistungsdatum, Zahlungsziel in Tagen (Vorbelegung 14) | Pflichtangaben einer Rechnung; die Druckansicht zeigt das Fälligkeitsdatum | 2026-12-18 |
| Feste Kopie von Firmen- und Kundendaten bei der Rechnung | Alte Rechnungen ändern ihr Aussehen nicht (Entscheidung des Nutzers, Datenmodell) | 2026-12-18 |
| Umsatzsteuer je Satz aus der Summe der Positionssummen, nicht je Position | Übliche Berechnung auf Rechnungen; weniger Rundungsabweichung | 2026-12-18 |
| Höchstens 50 Positionen, Grenzen für Preis und Menge | Hält Formular und Druckseite beherrschbar | 2026-12-18 |
| Liste nur mit Nummer, Kunde, Datum, Brutto, neueste zuerst | Genügt bei unter 100 Rechnungen im Monat | 2026-12-18 |
| Bestätigungsdialog vor dem Ausstellen bleibt; AC-6 (kein Dialog bei Fehlern) und AC-7 (nach Bestätigung) nennen ihn | Die Rechnung ist danach fest; Seitenmuster in `docs/app-shell.md` verlangt Rückfrage bei endgültigen Aktionen | 2026-12-19 |
| Liste nach Erstellzeitpunkt, höchstens 500 mit Hinweis | Rechnungsdatum ist frei wählbar, Nummer folgt dem Jahr des Datums; Supabase schneidet ab 1000 Zeilen still ab | 2026-12-19 |
