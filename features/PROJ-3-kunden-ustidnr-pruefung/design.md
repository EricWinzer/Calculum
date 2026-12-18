# PROJ-3 — Technisches Design: Kunden & USt-IdNr.-Prüfung

> Das technische Design (das WIE) zu `spec.md`. Zwei Leser: Eric (gibt frei) und `/build` (baut
> danach). Kein Code, aber so genau, dass nichts geraten werden muss.
> Owner: `/architecture`. Der Status steht nur in `features/INDEX.md`.
> Grundlage: ADR-002 (eigener Datenbereich je Konto), ADR-003 (VIES, Ausfall darf nichts blockieren),
> ADR-005 (deutsche Fachbegriffe im Code). Rahmen und Seitenmuster: `docs/app-shell.md`.

## Komponentenstruktur

Alle Seiten liegen im Bereich „Kunden“ des geschützten Rahmens (PROJ-2). Der Eintrag in der Navigation
bleibt „Kunden“ und ist auch auf den Unterseiten aktiv (Regel aus PROJ-2: Adresse gleich oder darunter).

```
/kunden  (Liste)
+-- Hinweisleiste (Firmendaten unvollständig, aus PROJ-2)
+-- Seitenkopf „Kunden“ + Hauptaktion „Kunde anlegen“
+-- Suchfeld (filtert beim Tippen nach Name oder Ort)
+-- Tabelle: Name · Ort · Kundenart · USt-IdNr.-Status (Zeile ist ein Link zum Kunden)
+-- Leerer Zustand (kein Kunde): Symbol, ein Satz, „Kunde anlegen“
+-- Kein Treffer: „Kein Kunde gefunden.“
+-- Laden: Skeleton in Tabellenform · Fehler: Klartext + „Erneut versuchen“ (Rahmen aus PROJ-2)

/kunden/neu  (Kunde anlegen)
+-- Hinweisleiste · Seitenkopf „Kunde anlegen“
+-- Auswahl Kundenart: „Unternehmen“ | „Privatperson“ (Optionsfelder, Vorauswahl Unternehmen)
+-- Formular: Name · Straße und Hausnummer · PLZ · Ort · Land · USt-IdNr. (nur Unternehmen) · E-Mail
+-- Knöpfe „Speichern“ (zeigt „Speichere …“ bzw. „Speichere und prüfe …“, solange die Anfrage läuft) und „Abbrechen“

/kunden/[id]  (Kunde ansehen)
+-- Hinweisleiste · Seitenkopf: Name, Aktionen „Bearbeiten“ und „Löschen“
+-- Hinweis „Diese USt-IdNr. hat auch Kunde X“ (nur bei doppelter Nummer, AC-12)
+-- Karte „Angaben“: Kundenart, Name, Anschrift, E-Mail
+-- Karte „USt-IdNr.“ (nur Unternehmen): Nummer, Status mit Zeitpunkt, Grund bei „Nicht prüfbar“,
|   Knopf „Erneut prüfen“ (nur wenn eine Nummer eingetragen ist)
+-- Karte „Prüfverlauf“ (nur Unternehmen): Tabelle Zeitpunkt · Nummer · Ergebnis · Grund, neueste oben
+-- Dialog „Kunde löschen?“ (drei Zeilen: „Kunde“, Name, „und der Prüfverlauf dieses Kunden werden endgültig gelöscht.“; Knöpfe „Löschen“ bzw. „Lösche …“ und „Abbrechen“)

/kunden/[id]/bearbeiten  (Kunde ändern)
+-- wie „Kunde anlegen“, Kundenart steht nur als Text da und lässt sich nicht ändern
```

Der Status der USt-IdNr. ist ein Badge mit Text (nie nur Farbe, `docs/design-system.md`): Gültig
(Erfolg), Ungültig (Fehler), Nicht prüfbar (Warnung), Noch nicht geprüft (neutral), Keine (neutraler
Strich „–“ mit Text „Keine“). Zeitpunkte werden fest in deutscher Zeit angezeigt (`Europe/Berlin`,
Beispiel „18.12.2026, 14:32 Uhr“), auf dem Server formatiert.

Eine Adresse eines fremden oder nicht vorhandenen Kunden (auch eine ungültige Kennung) zeigt „Seite nicht
gefunden“ (AC-26), ohne einen Unterschied, ob es den Kunden gibt.

## Code-Struktur

Implementierung unter `src/features/kunden/` (Regel aus `docs/stacks/framework-nextjs.md`). Routen-Dateien
unter `src/app/(geschuetzt)/kunden/` binden sie nur ein.

| Modul / Pfad | Aufgabe und Schnittstelle | Darf nutzen |
| --- | --- | --- |
| `src/features/kunden/kunden.schema.ts` | Eingaben für Anlegen und Ändern: je Kundenart die Felder aus dem Datenmodell, Normalisierung (Leerzeichen entfernen, USt-IdNr. in Großbuchstaben ohne Leerzeichen, leere freiwillige Felder werden „keine Angabe“), alle Fehler auf einmal. Gilt im Browser und auf dem Server. | Zod, `src/lib/formate/*.rules.ts` |
| `src/features/kunden/kunden.rules.ts` | Reine Regeln: `aktuellerStatus(nummer, prüfungen)` (Status aus der neuesten Prüfung **zur heutigen Nummer**), `pruefungNoetig(alteNummer, neueNummer)`, Suchfilter über Name und Ort, Sortierung nach Name (deutsche Sortierung), Zeitpunkt-Anzeige, Meldungstexte je Grund und Ergebniscode | rein |
| `src/features/kunden/vies.integration.ts` | Server-only. `viesPruefen(nummer)` ruft die VIES-Schnittstelle auf und gibt immer ein Ergebnis zurück (gültig, ungültig oder nicht prüfbar mit Grund), nie eine Ausnahme für erwartete Fehler | Standard-`fetch`, `kunden.rules.ts` |
| `src/features/kunden/ustidnr-drosselung.rules.ts` | Rein: aus den Zeitpunkten der letzten Prüfungen und „jetzt“ → frei oder gesperrt | rein |
| `src/features/kunden/ustidnr-drosselung.ts` | Server-only. Zähler im Arbeitsspeicher je Konto: `pruefungBeginnen(kontoId)` → frei (zählt sofort) oder gesperrt | `ustidnr-drosselung.rules.ts` |
| `src/features/kunden/kunden.data.ts` | Server-only. Lesen, Anlegen, Ändern, Löschen von Kunden und Lesen und Anlegen von Prüfungen, immer mit der Sitzung des Nutzers: `kundenListe()`, `kundeLaden(id)`, `kundeAnlegen(daten)`, `kundeAendern(id, daten)`, `kundeLoeschen(id)`, `anderenKundenMitNummer(id, nummer)`, `pruefungenLaden(kundeId)`, `pruefungSpeichern(...)` | `src/lib/supabase/server.ts`, `src/lib/auth/zugang.ts` |
| `src/features/kunden/kunden.actions.ts` | Server Actions `kundeAnlegen`, `kundeAendern`, `ustIdnrPruefen`, `kundeLoeschen`. Jede prüft Anmeldung, validiert erneut und koordiniert Daten, Drosselung und VIES. Ergebnis immer ein Ergebnisobjekt mit Code und Meldung | Schema, Regeln, Data, Integration, Drosselung, `zugang.ts` |
| `src/features/kunden/kunden-liste.tsx` | Client: Suchfeld, Tabelle, Filter, leerer Zustand | Regeln, UI |
| `src/features/kunden/kunden-formular.tsx` | Client: Formular zum Anlegen und Ändern (react-hook-form mit dem Schema), Kundenart-Auswahl, Anzeige der Feldfehler | Actions, Schema, UI |
| `src/features/kunden/ustidnr-status.tsx` | Badge für den Status mit Text | UI |
| `src/features/kunden/ustidnr-karte.tsx` | Client: Karte „USt-IdNr.“ mit „Erneut prüfen“ (Knopf gesperrt, solange die Prüfung läuft) | Actions, `ustidnr-status.tsx` |
| `src/features/kunden/pruefverlauf.tsx` | Tabelle des Verlaufs | Regeln, UI |
| `src/features/kunden/kunde-loeschen-dialog.tsx` | Client: Bestätigungsdialog, ruft die Action, bei Erfolg zurück zur Liste | Actions, `alert-dialog` |
| `src/lib/formate/plz.rules.ts` (neu) | Die PLZ-Regel (DE genau 5 Ziffern, sonst 2 bis 10 Zeichen) wird aus `firmendaten.schema.ts` in ein gemeinsames Modul gezogen, das Firmendaten und Kunden nutzen. Verhalten und Tests der Firmendaten bleiben unverändert | rein |
| `src/app/(geschuetzt)/kunden/page.tsx` (ersetzt den Platzhalter) | Liste: lädt auf dem Server, bindet Hinweisleiste und Liste ein | Data, Regeln, Liste |
| `src/app/(geschuetzt)/kunden/loading.tsx`, `neu/page.tsx`, `[id]/page.tsx`, `[id]/loading.tsx`, `[id]/bearbeiten/page.tsx` | Seiten wie in der Komponentenstruktur | Feature-Komponenten |

Der bestehende `src/app/(geschuetzt)/error.tsx` fängt Ladefehler ab (Muster aus PROJ-2). Das Löschen eines Kunden
und andere Mutationen laufen nur über Server Actions, nie über eigene API-Routen.

## Footprint

- **Code und Tests:** die Module oben. Tests daneben: `kunden.schema.test.ts`, `kunden.rules.test.ts`,
  `vies.integration.test.ts` (mit nachgebildeter Antwort, ohne echten Aufruf), `ustidnr-drosselung.rules.test.ts`,
  `ustidnr-drosselung.test.ts`, `kunden.actions.test.ts` (Supabase und VIES nachgebildet),
  `kunden-liste.test.tsx`, `ustidnr-karte.test.tsx`, `plz.rules.test.ts`.
- **Migrationen, Tabellen, Zugriffsregeln:** eine Migration `supabase/migrations/<zeit>_kunden.sql` mit den Tabellen
  `kunden` und `ustidnr_pruefungen`, Row Level Security, Spaltenrechten, Trigger für „Geändert am“ und der
  Datenbankregel „höchstens eine Prüfung je Kunde und Sekunde“.
- **Umgebungsvariablen:** keine neuen. VIES braucht keinen Schlüssel; die Adresse der Schnittstelle steht als Konstante
  im Code.
- **Pakete:** keine neuen. Genutzt werden `src/components/ui/` (table, badge, radio-group, select, input, alert,
  alert-dialog, card, skeleton, field), `react-hook-form`, `zod`, `sonner`.
- **Anknüpfungspunkte:** Navigation unverändert (Eintrag „Kunden“ besteht); Seitenmuster und Hinweisleiste aus PROJ-2;
  `src/lib/formate/` (USt-IdNr., Länder, neu PLZ); externer Dienst VIES (`ec.europa.eu`, öffentlich, ohne Schlüssel),
  ausgehende HTTPS-Verbindung vom Server nötig (auch später auf der NAS).

## Qualität und Fehlerverhalten

| AC/EC | Bedingung und Erwartung | Was es sicherstellt | Geplanter Nachweis |
| --- | --- | --- | --- |
| AC-17 | VIES antwortet nicht: nach höchstens 10 Sekunden endet die Prüfung mit „Nicht prüfbar“; währenddessen ist der Knopf gesperrt | Zeitlimit von 10 Sekunden am Aufruf; Knopf gesperrt, solange die Action läuft | Test mit verzögerter Antwort; `/qa`: Aufruf gegen unerreichbare Adresse, Zeit messen |
| AC-21 | Mehr als 10 Prüfungen in 60 Sekunden je Konto werden abgelehnt, ohne Verlaufseintrag | Zähler je Konto im Arbeitsspeicher, vor dem VIES-Aufruf, in einem Schritt prüfen und zählen | Unit-Tests mit Zeit als Eingabe; `/qa`: elfte Prüfung binnen einer Minute im Browser |
| AC-23 | Kein Ändern und kein Löschen einzelner Verlaufseinträge | Nutzer haben auf `ustidnr_pruefungen` nur die Rechte „lesen“ und „anlegen“; löschen geschieht nur über das Löschen des Kunden | `/qa`: Änderungs- und Löschversuch mit dem Nutzerschlüssel direkt bei Supabase wird abgelehnt |
| AC-26 | Konto B und Unangemeldete sehen nie Kunden oder Prüfungen von Konto A | Row Level Security auf beiden Tabellen; Prüfungen sind zusätzlich über Konto und Kunde fest verknüpft | `/qa`: Abfrage als Konto B und anonym direkt bei Supabase → keine Zeilen |
| EC-2 | Dieselbe Prüfung zweimal gleichzeitig: höchstens ein Verlaufseintrag je Kunde und Sekunde | Die Datenbank lässt je Kunde nur eine Prüfung je Kalendersekunde zu; die zweite wird erkannt und zeigt das vorhandene Ergebnis | Test der Action mit gleichzeitigem zweiten Aufruf; `/qa`: Doppelklick |
| EC-3 | Kunde wird gelöscht, während seine Prüfung läuft: nichts wird gespeichert | Ein Verlaufseintrag verweist fest auf den Kunden; ohne Kunden scheitert das Anlegen | Test der Action mit gelöschtem Kunden |
| EC-4 | Nummer wird geändert, während die Prüfung der alten läuft | Der Status wird nicht gespeichert, sondern berechnet: gilt nur die neueste Prüfung zur heutigen Nummer | Unit-Test von `aktuellerStatus` |
| EC-5 | Zwei Tabs speichern denselben Kunden: letzter Stand gilt | Ändern überschreibt alle änderbaren Felder | Test der Action |
| AC-14 | Löschen mit vorhandener Rechnung wird abgelehnt | Die Datenbank verweigert das Löschen (Fremdschlüssel „verhindern“, legt PROJ-4 an); die Action übersetzt die Ablehnung | Test der Action mit nachgebildeter Ablehnung; echter Beleg erst mit PROJ-4 |

Annahme für die Listengröße: wenige hundert Kunden je Konto, alle werden geladen (Supabase liefert höchstens
1000 Zeilen je Abfrage). Wird das überschritten, braucht die Liste Seitenwechsel (Out of Scope, neu bewerten).

**Fehlerarten an den Actions** (immer ein Ergebnisobjekt, Texte ohne direkte Anrede):

- **Erwartete Ablehnung:**
  - `eingabe_ungueltig`: Feldfehler unter jedem betroffenen Feld, Eingaben bleiben stehen.
  - `zu_viele_pruefungen`: „Zu viele Prüfungen, bitte in einer Minute erneut versuchen.“ Der Kunde ist gespeichert, der Status lautet „Noch nicht geprüft“.
  - `kunde_nicht_gefunden`: „Dieser Kunde existiert nicht mehr.“ (EC-3)
  - `rechnungen_vorhanden`: „Dieser Kunde hat Rechnungen und kann nicht gelöscht werden.“ (AC-14)
  - `dienst_nicht_erreichbar`: Supabase antwortet nicht: „Der Dienst ist gerade nicht erreichbar. Bitte gleich erneut versuchen.“ (Muster aus PROJ-1)
- **Ergebnis „Nicht prüfbar“ ist keine Fehlermeldung, sondern ein Prüfergebnis** mit Grund (Tabelle unten). Es wird
  gespeichert und im Verlauf angezeigt.
- **Nicht angemeldet:** Weiterleitung auf `/anmelden`, es wird nichts verändert (EC-6).
- **Unerwarteter Fehler:** wird nicht verschluckt, die Fehlerseite aus PROJ-2 zeigt „Erneut versuchen“. Der Server
  protokolliert einmal mit Fehlercode und Quelle, nie mit Namen, Anschrift oder E-Mail-Adresse.

**Gründe für „Nicht prüfbar“** (gespeichert als kurzer Code, Anzeige mit Text):

| Code | Wann | Text |
| --- | --- | --- |
| `zeitueberschreitung` | keine Antwort innerhalb von 10 Sekunden | „VIES hat nicht geantwortet, bitte später erneut prüfen.“ |
| `dienst_nicht_erreichbar` | Verbindungsfehler, Serverfehler oder „Dienst nicht verfügbar“ von VIES | „VIES ist gerade nicht erreichbar, bitte später erneut prüfen.“ |
| `dienst_ausgelastet` | VIES meldet zu viele gleichzeitige Anfragen | „VIES ist gerade ausgelastet, bitte später erneut prüfen.“ |
| `land_nicht_verfuegbar` | VIES meldet, dass der Dienst dieses Mitgliedstaats nicht antwortet | „Der Dienst dieses Landes antwortet gerade nicht, bitte später erneut prüfen.“ |
| `land_nicht_abgedeckt` | Präfix der Nummer gehört nicht zu den von VIES abgedeckten Staaten (Vorsichtsregel, ohne Aufruf) | „Dieses Land wird von VIES nicht abgedeckt.“ |
| `antwort_unerwartet` | Antwort von VIES ist nicht lesbar oder hat ein unbekanntes Format | „VIES hat unerwartet geantwortet, bitte später erneut prüfen.“ |

Die genauen Fehlerwörter, die VIES in seiner Antwort liefert, prüft `/build` gegen die Live-Schnittstelle (Statusabfrage
und Einzelabfrage); die Abbildung auf die Codes oben ist die Anforderung.

## Datenmodell

**Kunde** (Tabelle `kunden`, Supabase in Frankfurt), viele Zeilen je Konto:

- Kennung — eindeutig, automatisch
- Konto — Pflicht, verweist auf den Supabase-Auth-Nutzer; wird beim Anlegen vom Server aus der Sitzung gesetzt und
  ist danach nicht änderbar; wird mit dem Konto gelöscht
- Kundenart — Pflicht, eine von: Unternehmen, Privatperson; nach dem Anlegen nicht änderbar
- Name — Pflicht, Text, 1 bis 100 Zeichen, getrimmt (bei Unternehmen der Firmenname, bei Privatpersonen Vor- und
  Nachname in einem Feld)
- Straße und Hausnummer — Pflicht, Text, höchstens 100
- PLZ — Pflicht, Text, höchstens 10; bei Land DE genau 5 Ziffern, sonst 2 bis 10 Zeichen aus Buchstaben, Ziffern,
  Leerzeichen, Bindestrich (gleiche Regel wie Firmendaten)
- Ort — Pflicht, Text, höchstens 60
- Land — Pflicht, Ländercode (zwei Buchstaben) aus der Länderliste der Firmendaten; das Formular schlägt DE vor
- USt-IdNr. — optional, nur bei Unternehmen (bei Privatpersonen verweigert die Datenbank einen Wert), Text, höchstens
  14, gespeichert in Großbuchstaben ohne Leerzeichen; Präfix eines EU-Staats (Griechenland „EL“); bei DE genau 9 Ziffern,
  sonst 2 bis 12 Buchstaben oder Ziffern (Regel aus PROJ-1). Nummern anderer Länder (z. B. Schweiz) sind nicht zulässig.
- E-Mail — optional, höchstens 254, gültiges Format (Regel wie Kontakt-E-Mail der Firmendaten)
- Angelegt am, Geändert am — Zeitstempel, automatisch

**USt-IdNr.-Prüfung** (Tabelle `ustidnr_pruefungen`), ein Eintrag je abgerufener Prüfung, gehört genau einem Kunden:

- Kennung — eindeutig, automatisch
- Konto — Pflicht, wird von der Datenbank aus der Sitzung gesetzt, nicht vom Nutzer
- Kunde — Pflicht; fest mit dem Kunden **desselben Kontos** verknüpft; wird mit dem Kunden gelöscht
- Geprüfte USt-IdNr. — Pflicht, Text, höchstens 14 (die Nummer zum Zeitpunkt der Prüfung)
- Ergebnis — Pflicht, eines von: gültig, ungültig, nicht prüfbar
- Grund — nur bei „nicht prüfbar“ Pflicht, sonst leer; einer der Codes aus der Tabelle oben
- Abgerufen am — Zeitstempel, von der Datenbank beim Anlegen gesetzt, nicht vom Nutzer
- Sekunde des Abrufs — von der Datenbank berechnet (ganze Sekunde aus „Abgerufen am“); je Kunde nur einmal erlaubt (EC-2)

**Status einer Nummer** wird nicht gespeichert, sondern berechnet (`aktuellerStatus`): hat der Kunde keine Nummer → „Keine“;
sonst das Ergebnis des neuesten Eintrags, dessen geprüfte Nummer der heutigen Nummer gleicht; gibt es keinen →
„Noch nicht geprüft“. Ändert oder löscht der Nutzer die Nummer, gilt das alte Ergebnis damit von selbst nicht mehr
(AC-20), der Verlauf bleibt unverändert (AC-23).

- **Zugriff Kunden:** angemeldete Nutzer lesen, legen an, ändern und löschen nur Zeilen ihres eigenen Kontos. Änderbar
  sind Name, Straße, PLZ, Ort, Land, USt-IdNr., E-Mail; Konto, Kundenart und Zeitstempel nicht.
- **Zugriff Prüfungen:** angemeldete Nutzer lesen nur eigene Einträge und legen nur eigene an (Kunde, geprüfte Nummer,
  Ergebnis, Grund). Ändern und Löschen ist ihnen nicht erlaubt; Einträge verschwinden nur mit ihrem Kunden.
  Unangemeldete sehen und tun nichts.
- **Aufbewahrt:** Kunde bis der Nutzer ihn löscht oder das Konto gelöscht wird; Prüfungen mit dem Kunden (AC-24,
  Entscheidung des Nutzers). Keine automatische Löschung. Prototype: keine echten Kundendaten.
- **Datenweitergabe:** An VIES geht nur die USt-IdNr. (Land und Nummer), keine Namen, Anschriften oder E-Mail-Adressen.
- **Nummer doppelt:** Mehrere Kunden eines Kontos dürfen dieselbe Nummer haben (AC-12). Die Seite „Kunde ansehen“ zeigt
  den Hinweis, solange es einen anderen Kunden mit derselben Nummer gibt.
- **Löschsperre:** Sobald PROJ-4 die Tabelle der Rechnungen anlegt, verweist jede Rechnung fest auf ihren Kunden mit der
  Regel „Löschen des Kunden verhindern“. Das ist eine Anforderung an PROJ-4 (siehe `docs/data-model.md`); PROJ-3 übersetzt die
  Ablehnung in die Meldung `rechnungen_vorhanden`.

## Verhalten und Zugriff

Alle Operationen verlangen eine Anmeldung (Weiterleitung auf `/anmelden`, sonst keine Wirkung). Jede validiert die Eingabe
auf dem Server erneut, auch die Kennung des Kunden (muss eine gültige Kennung sein, sonst „nicht gefunden“).

- **Kunden auflisten:** nur eigene Kunden, mit ihren Prüfungen für die Statusberechnung; sortiert nach Name.
- **Kunde laden:** nur ein eigener Kunde mit allen seinen Prüfungen, neueste zuerst; sonst „nicht gefunden“.
- **Kunde anlegen:** Eingabe prüfen → Kunde speichern → hat der Kunde eine Nummer, `Prüfung durchführen` → Ergebnis mit
  Kennung des Kunden zurück; der Browser zeigt „Kunde gespeichert“ und öffnet den Kunden. Abgelehnt: ungültige
  Eingabe, nicht angemeldet.
- **Kunde ändern:** Eingabe prüfen → alle änderbaren Felder überschreiben → hat sich die Nummer geändert und ist sie nicht
  leer, `Prüfung durchführen`. Ist die Nummer gleich geblieben, wird nicht geprüft. Die Kundenart wird nicht angenommen.
- **Erneut prüfen:** nur bei einem Unternehmen mit Nummer; `Prüfung durchführen` für die heutige Nummer.
- **Prüfung durchführen** (gemeinsam für die drei Fälle):
  1. Drosselung: höchstens 10 begonnene Prüfungen je Konto in den letzten 60 Sekunden; die elfte wird abgelehnt
     (`zu_viele_pruefungen`), ohne VIES aufzurufen und ohne Verlaufseintrag.
  2. VIES-Aufruf mit Zeitlimit 10 Sekunden; das Ergebnis ist immer gültig, ungültig oder nicht prüfbar mit Grund.
  3. Eintrag im Verlauf speichern, auch bei „nicht prüfbar“. Gibt es in dieser Sekunde schon einen Eintrag (EC-2), wird kein
     zweiter angelegt und das vorhandene Ergebnis angezeigt. Gibt es den Kunden nicht mehr (EC-3), wird nichts gespeichert
     (`kunde_nicht_gefunden`).
  4. Seite neu laden lassen, damit Status und Verlauf stimmen.
- **Kunde löschen:** Rückfrage im Browser → Kunde löschen (Prüfungen gehen mit); gibt es Rechnungen, lehnt die Datenbank
  ab (`rechnungen_vorhanden`). Ist der Kunde schon gelöscht, ist das Ergebnis dasselbe wie bei Erfolg.
- **Doppelte Nummer:** beim Laden eines Kunden mit Nummer wird gesucht, ob ein anderer eigener Kunde dieselbe hat.

## Abhängigkeiten

Keine neuen Pakete. Genutzt werden das vorhandene Standard-`fetch` des Servers für VIES und die bestehenden Pakete
`@supabase/ssr`, `zod`, `react-hook-form`, `@hookform/resolvers`, `sonner`.

## Einstellungen, die du vornimmst

Keine. VIES braucht keinen Schlüssel, die Supabase-Verknüpfung (`supabase link`) besteht aus PROJ-1; `/build` spielt die
Migration wie dort ein. Vor dem Betrieb auf der NAS muss der Server ausgehend `ec.europa.eu` über HTTPS erreichen; das
ist eine Netzvoraussetzung und kein Dashboard-Schritt.

## Technische Entscheidungen

| Entscheidung | Begründung | Alternative | Nachteil | Datum |
| --- | --- | --- | --- | --- |
| Prüfung läuft als Server-Aktion; der Browser ruft VIES nie selbst | Zeitlimit, Drosselung und Verlaufseintrag liegen an einer Stelle; VIES sieht nur die Adresse des Servers | Prüfung im Browser | Der Nutzer wartet bei „Speichern“ bis zu 10 Sekunden zusätzlich | 2026-12-18 |
| Kunde wird zuerst gespeichert, dann geprüft, in derselben Aktion | Ein Ausfall von VIES kann das Speichern nie verhindern (ADR-003, AC-18); kein Zwischenzustand im Browser | Zwei Aufrufe, vom Browser gesteuert | Die Aktion wartet auf VIES, ehe der Browser den Kunden öffnet | 2026-12-18 |
| Status wird berechnet, nicht gespeichert | Keine zwei Wahrheiten; Nummernwechsel (AC-20) und gleichzeitige Änderung (EC-4) stimmen von selbst | Statusspalte am Kunden, bei jeder Prüfung nachgeführt | Die Liste lädt die Prüfungen mit | 2026-12-18 |
| Prüfverlauf als eigene Tabelle mit festem Bezug auf Konto **und** Kunde | Prüfungen gehören immer zu einem Kunden desselben Kontos, auch bei direkten Aufrufen; einfache Zugriffsregeln | nur Bezug auf den Kunden | zusätzliche Eindeutigkeit am Kunden nötig | 2026-12-18 |
| Verlauf nur lesen und anlegen, kein Ändern oder Löschen für Nutzer | Unveränderlichkeit (AC-23) wird in der Datenbank durchgesetzt, nicht nur in der Oberfläche | Prüfung nur in der App | Fehleinträge lassen sich nicht korrigieren, nur mit dem Kunden entfernen | 2026-12-18 |
| **Tragend:** Verlauf wird mit der Sitzung des Nutzers geschrieben, nicht mit einem Server-Schlüssel | Kein Generalschlüssel in der App (wie PROJ-1); Zeitpunkt, Konto und Unveränderlichkeit sichert die Datenbank. Von Eric am 2026-12-18 für den Prototyp akzeptiert | Eintrag nur durch den Server mit geheimem Supabase-Schlüssel | Wer die Schnittstelle direkt aufruft, könnte für seine eigenen Kunden ein Ergebnis eintragen, das VIES nie geliefert hat. Der Verlauf belegt damit nur Abruf-Absicht, nicht beweisbar das Ergebnis. Vor echtem Einsatz neu bewerten (`/init quality`); Umstieg: Schreibweg auf einen Server-Schlüssel oder eine Datenbankfunktion mit eigenen Rechten umstellen, bestehende Einträge bleiben | 2026-12-18 |
| Zeitpunkt „Abgerufen am“ setzt die Datenbank | Der Nutzer kann den Zeitpunkt nicht wählen | Zeitpunkt der App oder von VIES | Es ist der Zeitpunkt des Speicherns, wenige Millisekunden nach dem Abruf | 2026-12-18 |
| Höchstens ein Eintrag je Kunde und Sekunde per Datenbankregel (EC-2) | Gilt auch bei zwei Tabs oder zwei Servern; ein Zähler in der App würde das nicht sichern | Sperre in der App | Zweiter Abruf läuft trotzdem bei VIES und wird dann verworfen | 2026-12-18 |
| Drosselung 10 Prüfungen je Minute und Konto im Arbeitsspeicher des Servers, gezählt vor dem VIES-Aufruf | Gleiches Prinzip wie die Anmeldesperre aus PROJ-1; ohne weiteres Konto; kein Zusammenspiel gleichzeitiger Anfragen, weil Zählen und Prüfen in einem Schritt geschieht | Zählen der Verlaufseinträge in der Datenbank (gleichzeitige Anfragen laufen durch); Upstash Redis | Zähler gehen beim Neustart verloren; gilt nur für eine Server-Instanz (lokal und NAS) | 2026-12-18 |
| Abgelehnte Prüfungen erzeugen keinen Verlaufseintrag (AC-21) | Der Verlauf belegt Abrufe, nicht Versuche | auch Ablehnungen eintragen | Kunde bleibt mit „Noch nicht geprüft“ zurück | 2026-12-18 |
| VIES-Schnittstelle: öffentliche REST-Abfrage der EU-Kommission ohne Schlüssel, Länder-Präfix und Nummer im Pfad, Zeitlimit 10 Sekunden, kein automatischer Neuversuch | ADR-003; der Nutzer kann jederzeit selbst erneut prüfen; Neuversuche würden die Wartezeit verlängern | Eigene Bibliothek für VIES (SOAP) | Die Schnittstelle der EU kann sich ändern; die Antwortformate sind in der Integration gekapselt, nur diese Datei ist betroffen | 2026-12-18 |
| Nummernbestandteile für den Pfad kommen nur aus der geprüften Nummer (Präfix aus der Liste, Rest nur Buchstaben und Ziffern) | Verhindert, dass Eingaben die Adresse des Aufrufs verändern (SEC-02) | Eingabe unverändert einsetzen | — | 2026-12-18 |
| Nur EU-Nummern erlaubt, die Formatregel aus PROJ-1 gilt unverändert | Von Eric am 2026-12-18 gewählt; eine gemeinsame Regel für Firmendaten und Kunden | Schweizer Nummern zulassen (würde PROJ-1 ändern) | Kunden aus der Schweiz bekommen keine USt-IdNr. eingetragen | 2026-12-18 |
| Fünfter Status „Noch nicht geprüft“ | Von Eric am 2026-12-18 gewählt; ehrlicher als „Nicht prüfbar“ ohne Eintrag | „Nicht prüfbar“ ohne Grund anzeigen | Spec nennt vier Status; Anpassung per `/refine PROJ-3` | 2026-12-18 |
| Kundenart und Konto lassen sich nicht ändern (Spaltenrechte) | Die Kundenart bleibt nach dem Anlegen fest (Produktentscheidung); der Verlauf gehört nie zu einem Privatkunden | Prüfung nur in der App | — | 2026-12-18 |
| Sortierung nach Name in der App mit deutscher Sortierregel | Umlaute richtig (Ä bei A) unabhängig von der Datenbank | Sortierung in der Datenbank | Alle Kunden werden geladen (siehe Annahme zur Listengröße) | 2026-12-18 |
| Suche im Browser über die geladene Liste | Wenige Kunden, kein Seitenwechsel; sofortige Reaktion | Suche in der Datenbank | Skaliert nur bis wenige hundert Kunden | 2026-12-18 |
| Kunde anlegen, ändern und löschen als Server Actions; Kunden-Kennung in der Adresse | Wie Firmendaten in PROJ-1; Row Level Security schützt zusätzlich bei erratener Kennung (AC-26) | eigene API-Routen | — | 2026-12-18 |
| PLZ-Regel in ein gemeinsames Modul `src/lib/formate/plz.rules.ts` ziehen | Firmendaten und Kunden brauchen dieselbe Regel (wie bei USt-IdNr. in PROJ-1) | Regel kopieren | berührt Code aus PROJ-1; verhaltensneutral, mit den vorhandenen Tests belegt | 2026-12-18 |
| Hinweis „doppelte USt-IdNr.“ als dauerhafter Hinweis auf der Seite des Kunden | Nach dem Speichern öffnet sich diese Seite; kein Zustand über die Weiterleitung nötig | Hinweis nur direkt nach dem Speichern | Der Hinweis steht auch später noch da, solange die Doppelung besteht | 2026-12-18 |

## Offene Fragen

- [ ] PROJ-2 AC-3 („Kunden“ zeigt einen Platzhalter ohne Knopf) gilt nach PROJ-3 nicht mehr. Vor `/qa` PROJ-3 per
  `/refine PROJ-2` die Spec anpassen, sonst meldet die Regression einen falschen Fehler.
- [x] `/refine PROJ-3`: AC-19 und EC-10 (Schweiz kommt nicht vor, VIES-Abdeckung nur als Ausfall eines Mitgliedstaats)
  und der fünfte Status „Noch nicht geprüft“ in AC-1 und AC-20 → erledigt am 2026-12-18 (AC-4 nennt keine Status).

## Umsetzungshinweise (aus `/build`)

Abweichungen von der Skizze oben, die beim Bauen entstanden sind. Keine Änderung an Spec oder Datenmodell.

- **Knopf im Formular:** Beim Speichern steht „Speichere …“, bei eingetragener USt-IdNr. „Speichere und prüfe …“.
  Speichern und Prüfen laufen in einer Server-Aktion, die Oberfläche sieht nur ein Ergebnis. „Prüfe …“ allein
  erscheint bei „Erneut prüfen“ auf der Seite des Kunden (AC-17).
- **„Kunde anlegen“ im Seitenkopf:** nur bei mindestens einem Kunden. Ohne Kunden trägt der leere Zustand die
  Aktion, damit sie nicht doppelt dasteht.
- **Link statt Knopf:** Aktionen, die zu einer Seite führen („Kunde anlegen“, „Abbrechen“), sind echte Links im
  Aussehen eines Knopfes. Der Knopf-Baustein mit `render={<Link />}` vergibt sonst die Rolle „button“.
- **Abgelehnte Prüfung nach dem Speichern:** Der Kunde ist gespeichert; eine Meldung weist auf die Drosselung hin,
  der Status lautet „Noch nicht geprüft“ (AC-21).
- **Hilfsfunktionen für das Formular** (`LEERER_KUNDE`, `fuersFormular`) liegen in `kunden.rules.ts`, weil die
  Seiten (Server) sie brauchen und eine Client-Datei sie nicht herausgeben kann.
- **Prüfung scheitert nach dem Speichern (BUG-3):** Ist der Kunde angelegt oder geändert und scheitert danach das
  Schreiben der Prüfung (Dienst nicht erreichbar oder anderer Fehler), meldet die Aktion „gespeichert“ mit dem
  Ausgang `nicht_abgeschlossen`. Eine Fehlermeldung mit „Erneut versuchen“ hätte beim zweiten Absenden einen
  doppelten Kunden angelegt. Das Formular zeigt eine Warnung („Die USt-IdNr. ließ sich nicht prüfen. Bitte auf der
  Kundenseite erneut prüfen.“), der Status lautet „Noch nicht geprüft“. Nur die Weiterleitung zur Anmeldung geht
  weiter nach oben (EC-6). „Erneut prüfen“ bleibt ein gewöhnlicher Fehler, denn dort ist nichts gespeichert worden.
  Nicht abgedeckt: Geht die Antwort der Aktion auf dem Weg zum Browser verloren, bleibt ein doppeltes Absenden
  möglich. Das bräuchte eine vom Browser vergebene Kennung und damit eine Änderung der Spaltenrechte.
- **Kunde während der Prüfung gelöscht (BUG-14, BUG-16, EC-3):** Wird der Kunde gelöscht, während die Prüfung läuft,
  endet sie mit `kunde_fehlt`; gespeichert wird nichts. Die Aktionen laden die Seite des Kunden dann nicht neu, denn
  das Neu-Rendern ersetzte die Meldung durch „Seite nicht gefunden“. Die Karte „USt-IdNr.“ und das Formular zeigen
  „Dieser Kunde existiert nicht mehr.“ Das Formular wechselt nicht auf die Kundenseite und bietet kein „Erneut
  versuchen“ an (beim Anlegen entstünde sonst ein zweiter Kunde).
- **Lösch-Fenster (BUG-12):** Der Knopf heißt „Löschen“ bzw. „Lösche …“ (nicht „Bestätigen“), der Text steht in drei
  Zeilen. `seitenkopf.tsx` gehört nach `docs/app-shell.md` zu PROJ-2; in einem `fix(PROJ-3)` kam dort nur eine
  Umbruchregel für lange Namen hinzu. Ob PROJ-2 dafür einen Vermerk braucht, entscheidet der Nutzer.
