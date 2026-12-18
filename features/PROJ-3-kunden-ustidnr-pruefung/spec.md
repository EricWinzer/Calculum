# PROJ-3: Kunden & USt-IdNr.-Prüfung

## Abhängigkeiten
- Benötigt: PROJ-1 (Benutzerkonto & Login) – Anmeldung, Datenbereich je Konto, Formatprüfung der USt-IdNr. und Länderliste
- Benötigt: PROJ-2 (App-Rahmen & Navigation) – Bereich „Kunden“, Hinweisleiste, Seitenmuster
- Grundlage: ADR-002 (eigener Datenbereich je Konto), ADR-003 (VIES, Ausfall darf das Schreiben nicht verhindern)
- Wird gebraucht von: PROJ-4 (Rechnung schreiben) – jede Rechnung geht an einen Kunden dieses Kontos

## User Stories
- Als Nutzer möchte ich Kunden anlegen, damit ich sie später auf Rechnungen auswählen kann, ohne Anschrift und Namen jedes Mal neu einzutippen.
- Als Nutzer möchte ich zwischen Unternehmen und Privatpersonen unterscheiden, weil nur Unternehmen eine USt-IdNr. haben.
- Als Nutzer möchte ich meine Kunden in einer Liste suchen, ansehen, ändern und löschen, um den Überblick zu behalten.
- Als Nutzer möchte ich die USt-IdNr. eines Unternehmens über den EU-Dienst VIES prüfen lassen, um zu wissen, ob ich die Nummer auf Rechnungen verwenden darf.
- Als Nutzer möchte ich jede Prüfung mit Datum und Ergebnis dokumentiert sehen, damit ich die Prüfung bei der Aufbewahrung der Rechnungsunterlagen nachweisen kann.
- Als Nutzer möchte ich weiterarbeiten können, wenn VIES nicht antwortet, damit ein Ausfall des Dienstes meine Rechnungen nicht aufhält.

## Nicht enthalten
- Rechnungen und das Übernehmen der Kundendaten in eine Rechnung (PROJ-4)
- E-Rechnung im ZUGFeRD-Format (PROJ-5); Leitweg-ID, Ansprechpartner und Kundennummer
- Ändern der Kundenart nach dem Anlegen
- Telefon, Notizen und weitere Angaben zum Kunden
- Seitenweise Anzeige, weitere Sortierungen und Filter der Kundenliste
- Import und Export von Kunden
- Abgleich von Name und Anschrift mit den Angaben von VIES
- Qualifizierte Bestätigungsabfrage mit der eigenen USt-IdNr. (die einfache VIES-Abfrage genügt vorerst)
- USt-IdNr. von Ländern außerhalb der EU (z. B. Schweiz, Vereinigtes Königreich); die Formatregel aus PROJ-1 gilt unverändert
- Ausdruck oder Export des Prüfverlaufs
- Gemeinsame Kunden mehrerer Konten
- Automatische regelmäßige Neuprüfung

## Akzeptanzkriterien

### Liste und Suche
- [ ] **AC-1** — Angenommen der Nutzer ist angemeldet und hat Kunden angelegt, wenn er „Kunden“ öffnet, dann sieht er eine Tabelle mit Name, Ort, Kundenart und Status der USt-IdNr. („Gültig“, „Ungültig“, „Nicht prüfbar“, „Noch nicht geprüft“, „Keine“), nach Name von A bis Z sortiert, und im Seitenkopf den Knopf „Kunde anlegen“.
- [ ] **AC-2** — Angenommen der Nutzer hat noch keinen Kunden, wenn er „Kunden“ öffnet, dann sieht er ein Symbol, einen Satz und den Knopf „Kunde anlegen“ statt der Tabelle.
- [ ] **AC-3** — Angenommen die Liste enthält mehrere Kunden, wenn der Nutzer im Suchfeld tippt, dann zeigt die Liste nur Kunden, deren Name oder Ort den Suchtext enthält (Groß- und Kleinschreibung egal), und bei keinem Treffer einen Satz „Kein Kunde gefunden“.
- [ ] **AC-4** — Angenommen die Liste ist sichtbar, wenn der Nutzer eine Zeile wählt, dann öffnet sich der Kunde mit allen Angaben, dem aktuellen Status der USt-IdNr., dem Prüfverlauf und den Aktionen „Bearbeiten“, „Erneut prüfen“ und „Löschen“.
- [ ] **AC-5** — Angenommen der Nutzer öffnet „Kunden“ oder einen einzelnen Kunden, wenn die Seite lädt oder ein Fehler auftritt, dann folgt sie dem Seitenmuster aus `docs/app-shell.md` (Hinweisleiste bei unvollständigen Firmendaten, Skeleton beim Laden, „Erneut versuchen“ bei Fehlern).

### Anlegen und Bearbeiten
- [ ] **AC-6** — Angenommen der Nutzer legt einen Kunden an, wenn er die Kundenart „Unternehmen“ wählt, dann verlangt das Formular Firmenname, Straße und Hausnummer, PLZ, Ort und Land und bietet optional USt-IdNr. und E-Mail-Adresse an.
- [ ] **AC-7** — Angenommen der Nutzer legt einen Kunden an, wenn er die Kundenart „Privatperson“ wählt, dann verlangt das Formular Vor- und Nachname, Straße und Hausnummer, PLZ, Ort und Land, bietet optional die E-Mail-Adresse an und zeigt kein Feld für die USt-IdNr.
- [ ] **AC-8** — Angenommen der Nutzer schickt das Formular ab, wenn Pflichtangaben fehlen oder Angaben falsch sind (Länge, PLZ-Aufbau passend zum Land, Aufbau der E-Mail-Adresse, Aufbau der USt-IdNr.), dann werden alle fehlerhaften Felder auf einmal markiert, jeweils mit einem Hinweis in Klartext, und es wird nichts gespeichert.
- [ ] **AC-9** — Angenommen die Angaben sind gültig, wenn der Nutzer speichert, dann erscheint der Kunde in der Liste, eine Rückmeldung bestätigt das Speichern, und er sieht den Kunden in der Detailansicht.
- [ ] **AC-10** — Angenommen ein Kunde existiert, wenn der Nutzer ihn bearbeitet und speichert, dann gelten die neuen Angaben in Liste und Detailansicht; die Kundenart lässt sich dabei nicht ändern und ist nur zur Anzeige sichtbar.
- [ ] **AC-11** — Angenommen der Nutzer trägt eine USt-IdNr. mit Leerzeichen oder Kleinbuchstaben ein, wenn er speichert, dann wird sie ohne Leerzeichen und in Großbuchstaben gespeichert und angezeigt.
- [ ] **AC-12** — Angenommen ein anderer Kunde dieses Kontos hat dieselbe USt-IdNr., wenn der Nutzer speichert, dann erscheint ein Hinweis mit dem Namen des vorhandenen Kunden, und das Speichern ist trotzdem möglich.

### Löschen
- [ ] **AC-13** — Angenommen ein Kunde existiert ohne Rechnung, wenn der Nutzer „Löschen“ wählt und in der Rückfrage bestätigt, dann sind der Kunde und sein Prüfverlauf gelöscht und die Liste wird angezeigt; bricht er ab, bleibt alles unverändert.
- [ ] **AC-14** — Angenommen auf einen Kunden verweist mindestens eine Rechnung, wenn der Nutzer ihn löschen will, dann ist das Löschen gesperrt, der Nutzer sieht den Grund, und Bearbeiten bleibt möglich. Prüfbar ist das erst, wenn PROJ-4 Rechnungen anlegt.

### USt-IdNr.-Prüfung
- [ ] **AC-15** — Angenommen der Nutzer speichert ein Unternehmen mit einer neuen oder geänderten USt-IdNr., wenn der Kunde gespeichert ist, dann wird die Nummer automatisch über VIES geprüft und der Nutzer sieht das Ergebnis „Gültig“, „Ungültig“ oder „Nicht prüfbar“ mit Datum und Uhrzeit des Abrufs.
- [ ] **AC-16** — Angenommen ein Unternehmen hat eine USt-IdNr., wenn der Nutzer „Erneut prüfen“ wählt, dann wird die Nummer erneut über VIES geprüft und das neue Ergebnis ersetzt den angezeigten Status.
- [ ] **AC-17** — Angenommen die Prüfung läuft, wenn der Nutzer wartet, dann zeigt der Knopf „Prüfe …“ (beim Speichern eines Kunden mit USt-IdNr. „Speichere und prüfe …“) und lässt sich nicht erneut auslösen; antwortet VIES nicht innerhalb von 10 Sekunden, endet die Prüfung mit „Nicht prüfbar“ und dem Hinweis „VIES hat nicht geantwortet, bitte später erneut prüfen“.
- [ ] **AC-18** — Angenommen VIES ist nicht erreichbar oder antwortet mit einem Fehler, wenn der Nutzer einen Kunden speichert, dann ist der Kunde trotzdem gespeichert und der Status lautet „Nicht prüfbar“ mit dem Grund.
- [ ] **AC-19** — Angenommen der Dienst des Mitgliedstaats einer USt-IdNr. antwortet bei VIES gerade nicht, oder VIES deckt das Länderpräfix der Nummer nicht ab, wenn die Nummer gespeichert oder geprüft wird, dann lautet der Status „Nicht prüfbar“ mit dem passenden Grund („Der Dienst dieses Landes antwortet gerade nicht, bitte später erneut prüfen.“ bzw. „Dieses Land wird von VIES nicht abgedeckt.“).
- [ ] **AC-20** — Angenommen der Nutzer ändert die USt-IdNr. eines Unternehmens, wenn er speichert, dann gilt das alte Ergebnis nicht mehr für die neue Nummer; sie wird neu geprüft. Löscht er die Nummer, lautet der Status „Keine“. Gibt es zur heutigen Nummer noch keine Prüfung (z. B. weil sie wegen der Drosselung abgelehnt wurde, AC-21), lautet der Status „Noch nicht geprüft“.
- [ ] **AC-21** — Angenommen der Nutzer ist angemeldet, wenn er mehr als 10 Prüfungen innerhalb einer Minute auslöst, dann wird die weitere Prüfung abgelehnt mit „Zu viele Prüfungen, bitte in einer Minute erneut versuchen“, und die abgelehnten Versuche erscheinen nicht im Verlauf.

### Prüfverlauf
- [ ] **AC-22** — Angenommen für einen Kunden wurden Prüfungen abgerufen, wenn der Nutzer den Kunden öffnet, dann sieht er den Verlauf mit der neuesten Prüfung oben; jeder Eintrag zeigt Datum und Uhrzeit des Abrufs, die geprüfte USt-IdNr., das Ergebnis und bei „Nicht prüfbar“ den Grund.
- [ ] **AC-23** — Angenommen ein Verlaufseintrag existiert, wenn der Nutzer den Kunden bearbeitet oder die USt-IdNr. ändert, dann bleibt der Eintrag unverändert erhalten, und es gibt keine Möglichkeit, einzelne Einträge zu ändern oder zu löschen.
- [ ] **AC-24** — Angenommen ein Kunde wird gelöscht (AC-13), wenn die Löschung bestätigt ist, dann ist sein Verlauf mitgelöscht.

### Zugriff
- [ ] **AC-25** — Angenommen niemand ist angemeldet, wenn „Kunden“ oder ein einzelner Kunde aufgerufen wird, dann erscheint die Anmeldeseite ohne Kundendaten.
- [ ] **AC-26** — Angenommen der Nutzer ist angemeldet, wenn er die Adresse eines Kunden aufruft, der zu einem anderen Konto gehört, dann sieht er „Seite nicht gefunden“ und keine Daten dieses Kunden; Liste, Suche, Prüfung und Verlauf zeigen nie Daten eines anderen Kontos.

## Randfälle
- **EC-1** — Angenommen VIES antwortet nicht oder mit einem Fehler, wenn der Nutzer prüft, dann bleibt die App bedienbar, es entsteht ein Verlaufseintrag „Nicht prüfbar“ mit Grund, und der Nutzer kann es später erneut versuchen.
- **EC-2** — Angenommen der Nutzer löst dieselbe Prüfung für einen Kunden zweimal aus (Doppelklick, zwei Tabs), wenn beide Anfragen ankommen, dann entsteht höchstens ein Verlaufseintrag pro Sekunde und Kunde.
- **EC-3** — Angenommen ein Kunde wird in einem anderen Tab gelöscht, während seine Prüfung läuft, wenn das Ergebnis eintrifft, dann wird nichts gespeichert und der Nutzer sieht „Dieser Kunde existiert nicht mehr“.
- **EC-4** — Angenommen die USt-IdNr. des Kunden wird in einem anderen Tab geändert, während die Prüfung der alten Nummer läuft, wenn das Ergebnis eintrifft, dann steht die geprüfte Nummer im Verlaufseintrag, aber der Status des Kunden gehört weiter zur neuen Nummer.
- **EC-5** — Angenommen zwei Tabs bearbeiten denselben Kunden, wenn beide speichern, dann gilt der zuletzt gespeicherte Stand.
- **EC-6** — Angenommen die Sitzung ist abgelaufen, wenn der Nutzer speichert, prüft oder löscht, dann erscheint die Anmeldeseite, und es wird nichts verändert.
- **EC-7** — Angenommen ein Name oder eine Anschrift ist sehr lang, wenn sie in der Liste steht, dann wird sie gekürzt und das Layout bleibt heil.
- **EC-8** — Angenommen ein Unternehmen hat keine USt-IdNr., wenn der Nutzer es öffnet, dann steht der Status „Keine“ und es gibt kein „Erneut prüfen“.
- **EC-9** — Angenommen die Formatprüfung der USt-IdNr. schlägt fehl, wenn der Nutzer speichert, dann wird nicht gespeichert und VIES nicht aufgerufen (AC-8).
- **EC-10** — Angenommen der Kunde ist ein Unternehmen im Ausland ohne EU-Mitgliedschaft (z. B. Schweiz), wenn er angelegt wird, dann ist das möglich, aber ohne USt-IdNr.: Das Feld nimmt nur Nummern mit EU-Präfix und gültigem Aufbau an (Regel aus PROJ-1), andere werden nach AC-8 abgelehnt.

## Technische Anforderungen
- Quality scenarios: Wartezeit VIES höchstens 10 Sekunden (AC-17), Drosselung 10 Prüfungen pro Minute und Konto (AC-21), Verlaufseinträge unveränderlich (AC-23). Annahme: unter 100 Rechnungen im Monat, also eine einzelne Liste ohne Seitenwechsel.
- Feldlängen wie bei den Firmendaten: Name 100, Straße 100, Ort 60, E-Mail 254 Zeichen; PLZ nach Land (DE: 5 Ziffern, sonst 2 bis 10 Zeichen).
- Geprüft bei 375, 768 und 1440 px Breite; Gestaltung nach `docs/design-system.md`.
- Entität „USt-IdNr.-Prüfung“ (Verlauf) ist neu im Datenmodell; `/architecture` ergänzt `docs/data-model.md` zuerst.
- Datenschutz: Qualitätsstufe `prototype`, keine echten Kundendaten; `/dsgvo` ist fällig, sobald die Stufe angehoben wird.

## Offene Fragen
- [x] AC-19 und EC-10 nannten die Schweiz → Nur EU-Nummern; Wortlaut von AC-19 und EC-10 angepasst (2026-12-18)
- [x] Ohne Verlaufseintrag braucht die Liste einen fünften Status → „Noch nicht geprüft“ in AC-1 und AC-20 ergänzt; AC-4 nennt keine Status und bleibt (2026-12-18)
- Beantwortet am 2026-12-18: Kundenart nicht änderbar; einfache VIES-Abfrage genügt; der Verlauf darf mit dem Kunden gelöscht werden; alle Empfänger (auch Privatpersonen) bekommen später eine ZUGFeRD-Rechnung (PROJ-5).

## Entscheidungsprotokoll

### Produktentscheidungen
| Entscheidung | Begründung | Datum |
|--------------|------------|-------|
| Kundenarten „Unternehmen“ und „Privatperson“ | Die Nutzer sind Unternehmer, die an Firmen und Privatleute schreiben; nur Unternehmen haben eine USt-IdNr. Alle Empfänger bekommen später eine ZUGFeRD-Rechnung (XML und lesbares PDF in einer Datei), PROJ-5 | 2026-12-18 |
| Kundenart nach dem Anlegen nicht änderbar | Der Prüfverlauf gehört nie zu einem Privatkunden ohne USt-IdNr. | 2026-12-18 |
| Einfache VIES-Abfrage genügt vorerst | Qualifizierte Bestätigung später, falls nötig | 2026-12-18 |
| Ein Feld „Name“: Firmenname bzw. Vor- und Nachname | Einheitliche Liste und Rechnung, keine getrennten Felder in Version 1 | 2026-12-18 |
| Pflicht: Name, Straße, PLZ, Ort, Land; optional: USt-IdNr. (nur Unternehmen), E-Mail | Reicht für Rechnung und E-Rechnung (ADR-004); Ansprechpartner, Kundennummer, Telefon, Notizen später | 2026-12-18 |
| Prüfung automatisch beim Speichern und per „Erneut prüfen“ | Das Ergebnis liegt ohne Zusatzschritt vor; die Wiederholung deckt Ausfälle und alte Ergebnisse ab | 2026-12-18 |
| Drei Zustände „Gültig“, „Ungültig“, „Nicht prüfbar“ | VIES-Ausfall oder fehlende Abdeckung darf das Schreiben nicht verhindern (ADR-003) | 2026-12-18 |
| Prüfverlauf statt nur letzter Prüfung | Gehört zur Aufbewahrungspflicht bei der Rechnungsschreibung (Entscheidung des Nutzers); Einträge unveränderlich | 2026-12-18 |
| „Nicht prüfbar“ steht im Verlauf | Belegt, dass ein Versuch stattfand | 2026-12-18 |
| Löschen nur ohne Rechnung; der Verlauf geht mit dem Kunden | Entspricht dem Datenmodell; der Nachweis hängt an der Rechnung; der Nutzer bestätigt, dass der Verlauf mit den Kundendaten gelöscht werden darf | 2026-12-18 |
| Knopftext beim Speichern mit USt-IdNr. „Speichere und prüfe …“ statt „Prüfe …“ (AC-17 angepasst) | Speichern und Prüfen laufen in einer Aktion; der Text nennt beides. „Prüfe …“ allein steht bei „Erneut prüfen“ (QA BUG-4, Entscheidung des Nutzers) | 2026-12-18 |
| Doppelte USt-IdNr. nur als Hinweis | Niederlassungen können dieselbe Nummer mit eigener Anschrift haben | 2026-12-18 |
| Wartezeit 10 Sekunden, Drosselung 10 Prüfungen pro Minute und Konto | Schützt den externen Dienst und den Verlauf vor Missbrauch | 2026-12-18 |
| Kein Abgleich zwischen Präfix der USt-IdNr. und Land der Anschrift | Ein Unternehmen kann eine Nummer eines anderen Landes führen; Aufbau prüft PROJ-1 | 2026-12-18 |
| Liste: eine Tabelle mit Suche, ohne Seitenwechsel | Wenige Kunden erwartet; weniger Aufwand | 2026-12-18 |
| Nur EU-Nummern im USt-IdNr.-Feld; „Nicht prüfbar“ bei Ausfall des Mitgliedstaats (ersetzt die Schweiz in AC-19 und EC-10) | Die gemeinsame Formatregel aus PROJ-1 bleibt unverändert; Kunden aus der Schweiz bekommen keine USt-IdNr. eingetragen | 2026-12-18 |
| Fünfter Status „Noch nicht geprüft“ | Ein Kunde mit Nummer, aber ohne Verlaufseintrag (Drosselung) soll nicht als „Nicht prüfbar“ erscheinen, denn dafür gäbe es keinen Beleg und keinen Grund | 2026-12-18 |
| Bei gleichzeitigem Speichern gilt der letzte Stand | Ein Konto, ein Nutzer; Sperrlogik wäre für Version 1 zu groß | 2026-12-18 |
