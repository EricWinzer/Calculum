# PROJ-2: App-Rahmen & Navigation

## Abhängigkeiten
- Benötigt: PROJ-1 (Benutzerkonto & Login) – Anmeldung, Abmelden, Firmendaten und deren Pflichtangaben
- Grundlage: `docs/app-shell.md` (Rahmen und Seitenmuster), `docs/design-system.md` (Gestaltung)

## User Stories
- Als angemeldeter Nutzer möchte ich von jeder Seite zu Rechnungen, Kunden und Firmendaten wechseln, um ohne Umwege zu arbeiten.
- Als neuer Nutzer möchte ich sehen, dass meine Firmendaten noch unvollständig sind, damit ich sie ergänze, bevor ich Rechnungen ausstellen will.
- Als Nutzer möchte ich zwischen heller und dunkler Darstellung wählen, um bei jedem Licht angenehm zu arbeiten.
- Als Nutzer mit dem Handy möchte ich die Navigation ein- und ausblenden, damit der Inhalt Platz hat.
- Als Nutzer möchte ich sehen, mit welchem Konto ich angemeldet bin, und mich abmelden.

## Nicht enthalten
- Inhalte von „Rechnungen“ (PROJ-4) und „Kunden“ (PROJ-3); PROJ-2 liefert nur den Rahmen. Beide Bereiche haben echte Inhalte und keinen Platzhalter mehr
- Druckansicht ohne Rahmen (PROJ-4)
- Seitenleiste am Desktop einklappen
- Übersichtsseite mit Kennzahlen, Brotkrumen-Navigation, Suche
- Konto-Einstellungen (Passwort oder E-Mail ändern, Konto löschen)
- Darstellungswahl im Konto speichern und auf andere Geräte übertragen
- Weitere Sprachen

## Akzeptanzkriterien

### Navigation und Seiten
- [ ] **AC-1** — Angenommen der Nutzer ist angemeldet, wenn er eine Seite des geschützten Bereichs öffnet, dann sieht er eine Seitenleiste mit ARIES-Logo und „Calculum“, den Einträgen „Rechnungen“, „Kunden“ und „Firmendaten“ in dieser Reihenfolge und darunter das Kontomenü.
- [ ] **AC-2** — Angenommen der Nutzer ist angemeldet, wenn er einen Navigationseintrag wählt, dann öffnet sich die zugehörige Seite, der Eintrag ist als aktiv hervorgehoben und der Browser-Tab zeigt „Seitentitel · Calculum“.
- [ ] **AC-3** — Angenommen der Nutzer ist angemeldet, wenn er „Rechnungen“ oder „Kunden“ öffnet, dann sieht er im Rahmen einen Seitentitel mit Erklärungssatz und den Inhalt des Bereichs. „Rechnungen“ (seit PROJ-4) und „Kunden“ (seit PROJ-3) sind echte Seiten; einen Platzhalter gibt es nicht mehr. Den Inhalt prüfen deren Specs.
- [ ] **AC-4** — Angenommen der Nutzer ist angemeldet, wenn er die Startadresse aufruft, sich anmeldet oder die Anmelde- oder Registrierseite aufruft, dann landet er auf „Rechnungen“. Nach einer neuen Registrierung landet er weiterhin auf „Firmendaten“.
- [ ] **AC-5** — Angenommen der Nutzer ist angemeldet, wenn er eine unbekannte Adresse aufruft, dann erscheint ohne Rahmen „Seite nicht gefunden“ mit Logo und dem Link „Zur Startseite“.
- [ ] **AC-6** — Angenommen niemand ist angemeldet, wenn „Rechnungen“, „Kunden“, „Firmendaten“ oder eine unbekannte Adresse aufgerufen wird, dann erscheint die Anmeldeseite ohne Navigation und ohne geschützte Inhalte.

### Hinweisleiste
- [ ] **AC-7** — Angenommen die Firmendaten sind unvollständig, wenn der Nutzer „Rechnungen“ oder „Kunden“ öffnet (beide Seiten, „Kunden“ seit PROJ-3 mit echtem Inhalt), dann steht oben im Inhalt „Firmendaten vervollständigen, um Rechnungen auszustellen“ mit einem Link zu „Firmendaten“; die Leiste lässt sich nicht schließen.
- [ ] **AC-8** — Angenommen die Firmendaten sind vollständig, wenn der Nutzer eine Seite öffnet, dann erscheint keine Hinweisleiste.
- [ ] **AC-9** — Angenommen der Nutzer ist auf „Firmendaten“, wenn die Daten unvollständig sind, dann erscheint dort keine Hinweisleiste (die Seite nennt die fehlenden Angaben selbst).

### Kontomenü und Darstellung
- [ ] **AC-10** — Angenommen der Nutzer ist angemeldet, wenn er das Kontomenü öffnet, dann sieht er seine E-Mail-Adresse, die Wahl „System“, „Hell“ und „Dunkel“ mit der aktiven Wahl markiert und „Abmelden“.
- [ ] **AC-11** — Angenommen der Nutzer ist angemeldet, wenn er im Kontomenü „Abmelden“ wählt, dann erscheint die Anmeldeseite und geschützte Seiten sind erst nach neuer Anmeldung erreichbar.
- [ ] **AC-12** — Angenommen noch keine Wahl wurde getroffen, wenn die App geöffnet wird, dann folgt die Darstellung der Einstellung des Geräts.
- [ ] **AC-13** — Angenommen der Nutzer wählt „Hell“ oder „Dunkel“, wenn er die Wahl trifft, dann ändert sich die Darstellung sofort und gilt nach Neuladen und auch auf Anmelde- und Registrierseite in diesem Browser weiter, ohne dass beim Laden kurz die andere Darstellung aufblitzt.

### Mobil und Bedienung
- [ ] **AC-14** — Angenommen der Bildschirm ist schmaler als 768 px, wenn eine geschützte Seite geöffnet wird, dann ist die Seitenleiste ausgeblendet und eine schmale Leiste oben zeigt das Logo und den Knopf „Navigation öffnen“.
- [ ] **AC-15** — Angenommen die Navigation ist mobil geöffnet, wenn der Nutzer einen Eintrag wählt, die Escape-Taste drückt oder daneben tippt, dann schließt sie sich.
- [ ] **AC-16** — Angenommen der Nutzer bedient die App mit der Tastatur, wenn er auf einer geschützten Seite erstmals die Tab-Taste drückt, dann erhält „Zum Inhalt springen“ den Fokus, und alle Einträge der Navigation und des Kontomenüs sind mit sichtbarem Fokus erreichbar.
- [ ] **AC-17** — Angenommen der Bildschirm ist schmaler als 768 px, wenn der Nutzer auf einer geschützten Seite nach unten scrollt, dann bleibt die Leiste mit Logo und „Navigation öffnen“ oben sichtbar.

## Randfälle
- **EC-1** — Angenommen die Sitzung ist abgelaufen oder in einem anderen Tab beendet, wenn der Nutzer die Seite wechselt, dann erscheint die Anmeldeseite.
- **EC-2** — Angenommen die Firmendaten können für die Hinweisleiste nicht geladen werden, wenn eine Seite geöffnet wird, dann erscheint keine Hinweisleiste und Seite und Navigation bleiben bedienbar.
- **EC-3** — Angenommen der Nutzer hat gerade die letzte Pflichtangabe gespeichert, wenn er zu „Rechnungen“ oder „Kunden“ (seit PROJ-3 mit echtem Inhalt) wechselt, dann ist die Hinweisleiste ohne Neuladen verschwunden.
- **EC-4** — Angenommen der Inhalt einer Seite kann nicht geladen werden, wenn der Fehler angezeigt wird, dann bleibt die Navigation bedienbar und es gibt „Erneut versuchen“.
- **EC-5** — Angenommen die E-Mail-Adresse ist sehr lang, wenn sie im Kontomenü steht, dann wird sie gekürzt und das Layout bleibt heil.
- **EC-6** — Angenommen der Browser speichert keine Daten, wenn der Nutzer die Darstellung wählt, dann gilt die Wahl für den laufenden Besuch und die App bleibt bedienbar.
- **EC-7** — Angenommen „Abmelden“ läuft bereits, wenn es erneut gewählt wird, dann passiert nichts zusätzlich; scheitert es, erscheint eine Meldung und der Nutzer bleibt angemeldet.

## Technische Anforderungen
- Geprüft bei 375, 768 und 1440 px Breite; Gestaltung nach `docs/design-system.md`
- Oberflächentexte ohne direkte Anrede (wie PROJ-1)

## Offene Fragen
- Keine

## Entscheidungsprotokoll

### Produktentscheidungen
| Entscheidung | Begründung | Datum |
|---|---|---|
| Platzhalter nur mit Titel und einem Satz, ohne Knopf | Es gibt dort noch nichts zu tun; ein toter Knopf wirkt wie ein Fehler | 2026-12-17 |
| Der Platzhalter gilt nur noch für „Rechnungen“ (bis PROJ-4); „Kunden“ ist seit PROJ-3 eine echte Seite | PROJ-3 hat den Platzhalter ersetzt; AC-3 beschreibt nur noch, was es noch gibt. Die AC-IDs bleiben unverändert | 2026-12-18 |
| Hinweisleiste überall außer auf „Firmendaten“, nicht schließbar | Dort stehen die fehlenden Angaben schon; die Leiste verschwindet, sobald die Daten vollständig sind | 2026-12-17 |
| Startseite nach der Anmeldung ist „Rechnungen“ (löst das vorläufige Ziel aus PROJ-1 ab) | Kernaufgabe der App, so im App-Rahmen festgelegt | 2026-12-17 |
| Darstellung gilt je Browser, nicht je Konto | Reicht für Version 1 und speichert nichts auf dem Server | 2026-12-17 |
| Seitenleiste am Desktop nicht einklappbar | Drei Einträge; das Einklappen bringt wenig | 2026-12-17 |
| Kein Schutz gegen Missbrauch nötig | PROJ-2 prüft keine Zugangsdaten | 2026-12-17 |
| Mobile Kopfleiste bleibt beim Scrollen oben (AC-17) | Auf dem iPhone 17e scrollte sie mit dem Inhalt weg; die Navigation ist unter 768 px nur über diese Leiste erreichbar. Ab 768 px steht die Seitenleiste ohnehin fest | 2026-12-18 |
| AC-3 verlangt keinen Platzhalter mehr: Auch „Rechnungen“ hat seit PROJ-4 echte Inhalte (vorher: Titel, Symbol, Satz „noch nicht verfügbar“, kein Knopf). Die AC-IDs bleiben unverändert | PROJ-4 hat den letzten Platzhalter ersetzt; sonst meldet die Regression einen falschen Fehler | 2026-12-19 |
