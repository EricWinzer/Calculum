# QA-Ergebnisse PROJ-4: Rechnung schreiben

**Geprüft:** 2026-12-19
**App-URL:** http://localhost:3000 (`probe.kind: http`). Ohne Anmeldung erreichbar sind nur die Umleitungen; Seiten mit Sitzung ließen sich nicht abrufen (siehe „Nicht geprüft“).
**Prüfer:** QA Engineer (AI), drei `qa-engineer`-Läufe ohne Kenntnis des Builds (Akzeptanz, Sicherheit, Regression), zusammengeführt von der Hauptsitzung
**Umfang:** `full` (Erstprüfung)
**Qualitätsstufe:** `prototype`

> Legende: `[x]` in diesem Lauf geprüft (mit Beleg) · `[ ] BUG` als fehlerhaft belegt · `[!] NOT VERIFIED` hier nicht prüfbar (mit Grund)

**Belege, die für alles gelten**
- Testsuite einmal vor den Läufen: `npm test` → `qa-suite.log`, 45 Dateien, 420 Tests, 0 Fehler.
- Datenbank: Alle Prüfungen der Funktion `rechnung_ausstellen`, der Rechenvektoren, der Zugriffsregeln und der Fremdschlüssel liefen als je ein `DO`-Block über `supabase db query --remote`, mit Testkonten nur innerhalb des Blocks, und brachen am Ende absichtlich ab. Danach: 0 Testkonten, 0 Rechnungen (`select count(*) from auth.users where email like 'qa-sec-%@example.invalid'` = 0). Die Funktion in der Datenbank ist dieselbe wie in der Migration (md5 von `prosrc` gleich).
- Ohne Anmeldung: `curl` auf `/rechnungen`, `/rechnungen/neu`, `/rechnungen/<uuid>`, `/rechnungen/<uuid>/druck`, `/rechnungen/abc/druck` → je 307 auf `/anmelden`.

## Akzeptanzkriterien

- [x] **AC-1 Liste:** Sortierung `erstellt_am desc`, `limit(501)` (`rechnungen.data.ts:81-85`), Spalten und Links, Hinweis bei mehr als 500, leerer Zustand mit Knopf (`rechnungen-liste.tsx:26-78`, `rechnungen/page.tsx:23-30`); `rechnungen-liste.test.tsx` (9), `rechnungen.data.test.ts:133,144`. [!] Gerenderte Liste mit Sitzung nicht abgerufen.
- [x] **AC-2 Voraussetzungen:** `neu/page.tsx:16-30`, `voraussetzungen.tsx:18-35`; `voraussetzungen.test.tsx` (3). Pflichtliste identisch mit der Datenbank: `firmendaten.rules.ts:8-16` ↔ Migration :211-220 (7 Angaben).
- [x] **AC-3 Formular-Vorbelegung:** `rechnung.schema.ts:144-152`, `rechnung-formular.tsx:180-198`; `rechnung-formular.test.tsx:107,119`. Zahlungsziel 91 → `eingabe_ungueltig` (Datenbank).
- [x] **AC-4 Positionen:** `rechnung.schema.ts:61-81`, `positionen-editor.tsx:52-53,158,177`; `positionen-editor.test.tsx` (11). Datenbank: 51/0 Positionen, 201 Zeichen, Einheit 21 Zeichen, Satz 16, Menge 0/negativ/mit Komma abgelehnt; 50 Positionen angenommen. Randfall Zeichenlänge siehe BUG-2.
- [x] **AC-5 Summen:** BigInt-Rechnung `rechnung.rules.ts:48-76`; Datenbank gleiche Werte (0,5×0,01 → 0,01; 10×0,03 @19 % → 0,30/0,06/0,36; 0,335×3,00 @7 % → 1,01/0,07/1,08; gemischt 28,55/4,19/32,74); `rechnung.rules.test.ts:54-170`, `summen-vorschau.test.tsx`.
- [x] **AC-6 Prüfung vor dem Speichern:** `rechnung-formular.tsx:74-77`, Server prüft erneut `rechnungen.actions.ts:38-43`; `rechnung-formular.test.tsx:130,262`, `rechnungen.actions.test.ts:72`. [!] Markierung und Fokus im Browser.
- [x] **AC-7 Erstellen:** Dialog `rechnung-erstellen-dialog.tsx:41-55`; Nummern 20260001 ff. lückenlos (Datenbank); Server rechnet selbst, Zusatzfelder `summe_netto`/`nettosumme` im Aufruf werden ignoriert; Weiterleitung `rechnung-formular.tsx:88`. Nebenpfad „Erneut versuchen“ siehe BUG-1.
- [x] **AC-8 Kopie bleibt:** Datenbank: nach Änderung von Kunde und Firmendaten zeigt die Rechnung weiter die alten Angaben.
- [x] **AC-9 Unveränderbar:** Datenbank als Eigentümer: INSERT/UPDATE/DELETE auf allen drei Tabellen → 42501 (9×); `authenticated` hat nur SELECT; keine Route und keine Action zum Ändern oder Löschen (`find src/app -path '*rechnungen*'`).
- [x] **AC-10 Druckansicht (Inhalt):** `(druck)/layout.tsx:5-26`, `druck-leiste.tsx:11`, `rechnung-dokument.tsx`; `rechnung-dokument.test.tsx` (14), `druck-leiste.test.tsx` (3). [!] A4-Umbruch und Optik: kein Browser.
- [x] **AC-11 Kunde mit Rechnung nicht löschbar (Datenbank):** DELETE läuft durch, `set constraints all immediate` → 23503, Kunde bleibt; Bearbeiten gelingt. App-Kette `kunden.data.ts:117` → `kunden.actions.ts:164-169` → `kunde-loeschen-dialog.tsx:51`. [!] Ob PostgREST den Fehler beim Abschluss als 23503 an die App gibt, ist nicht belegt (siehe „Nicht geprüft“).
- [x] **AC-12 Fremde Daten:** Datenbank: Konto B sieht 0/0/0 Zeilen von A; fremder oder fehlender Kunde → `kunde_nicht_gefunden` in beide Richtungen; anonym 42501; ungültige Kennung → `notFound()` (`rechnungen.data.ts:96`, `[id]/page.tsx:17`, `druck/page.tsx:23`). [!] „Seite nicht gefunden“ mit Sitzung nicht abgerufen.

## Randfälle

- [x] **EC-1 gleichzeitig:** Garantie belegt: `for update` auf der Firmendaten-Zeile vor der Nummernvergabe (Migration :169, :249-253) und `unique (konto_id, rechnungsnummer)` (:58). [!] Echtes Rennen nicht ausgelöst (würde ein Konto dauerhaft anlegen).
- [x] **EC-2 Doppelklick:** `unique (konto_id, absendekennung)` (:57) mit Rückgabe (:172-178); Datenbank: zweiter Aufruf → `bereits_vorhanden`, gleiche Rechnung; Sperre `rechnung-formular.test.tsx:210`. [!] Doppelklick im Browser.
- [x] **EC-3 Speichern scheitert:** Eine Transaktion; erzwungener Fehler beim Schreiben hinterlässt 0 Zeilen, nächste Nummer ohne Lücke; Formular `rechnung-formular.test.tsx:177,199`.
- [x] **EC-4 Kunde weg / Firmendaten unvollständig:** Datenbank `kunde_nicht_gefunden`, `firmendaten_unvollstaendig` mit Liste; `rechnung-formular.test.tsx:226,243`. [!] Zweiter Tab.
- [x] **EC-5 Jahr:** 2025 → 20250001, danach 2026 → …, danach 2025 → 20250002; 2000 und 2099 gehen, 1999 abgelehnt; Laufnummer 9999 → `nummernkreis_voll`.
- [x] **EC-6 Rundung:** 0,005 → 0,01 (Datenbank, `rechnung.rules.test.ts:55`); Nettosumme gleich Summe der Zeilen.
- [x] **EC-7 Grenzen:** Menge 100000, Preis 1.000.000,00 abgelehnt; Höchstmenge × Höchstpreis und ein Cent über 99.999.999,99 → `summe_zu_gross`, genau die Grenze angenommen; Knopf gesperrt `rechnung-formular.test.tsx:293`.
- [x] **EC-8 Lange Texte (Code):** `[overflow-wrap:anywhere]` (`rechnung-dokument.tsx:41,64,142`), `truncate` mit `title` (`rechnungen-liste.tsx:63-66`); `rechnung-dokument.test.tsx:226`, `rechnungen-liste.test.tsx:85`. [!] Optik und Druck.
- [x] **EC-9 Keine leere USt-IdNr.-Zeile:** `rechnung-dokument.tsx:71`; `rechnung-dokument.test.tsx:175`; Datenbank: Privatperson hat `empfaenger_ust_idnr` NULL.

## Sicherheit (Stufe `prototype`)

Kontrollen: SEC-01, SEC-02, SEC-03, SEC-05, SEC-06.

- [x] Keine Geheimnisse im Client-Bundle: `grep -rl` über `.next/static` und `.next/dev/static` nach `service_role`, `sb_secret_` u. a. → 0 Dateien; `src` ohne Service-Schlüssel.
- [x] Keine Geheimnisse in Git: `git log -p --all` und `git diff 4de1be4..HEAD` ohne Treffer; `.env*` in `.gitignore`.
- [x] Anmeldung: 307 auf `/anmelden`, auch mit `RSC`, `x-middleware-subrequest` und gefälschtem Cookie; `proxy.ts:13`, `(druck)/layout.tsx:13`, jede Datenfunktion und die Action beginnen mit `angemeldetenNutzerHolen()`.
- [x] Zugriff: RLS nur SELECT mit `(select auth.uid()) = konto_id`, `anon` ohne Rechte, Funktion gehärtet (`security definer`, `search_path=""`, Konto nur aus `auth.uid()`), Fremdkonto liest und ändert nichts, fremde Absendekennung wirkt nur im eigenen Konto.
- [x] `private` über die Schnittstelle nicht erreichbar: PGRST106; anonym 401/42501 auf Tabellen und Funktion.
- [x] Eingaben: SQL- und XSS-Zeichenketten bleiben Text (Tabelle `kunden` besteht weiter), kein `dangerouslySetInnerHTML` im Feature; Grenzwerte in Schema und Datenbank; Summen lassen sich über einen direkten Aufruf nicht vorgeben.
- [x] Keine Zugangsdaten oder Daten in der URL: `<form method="post">` mit `handleSubmit` (`rechnung-formular.tsx:132`).
- [x] Antworten enthalten nur nötige Spalten (`rechnungen.data.ts:18-28`), Protokolle nur Code und Status.
- [!] Rate Limiting für Aufruf der Funktion: nicht umgesetzt (optional); ein angemeldeter Nutzer kann beliebig viele Rechnungen erzeugen, begrenzt nur durch 9999 Nummern je Jahr.
- [!] Brute Force, Kontoaufzählung: trifft dieses Feature nicht (keine Zugangsdaten).
- [!] CSP, HSTS und weitere Header, XSS-Darstellung im Browser: `prototype`, kein Browser.

## Regression

- [x] PROJ-1/2/3: PROJ-4 hat an bestehendem Code nur `rechnungen/page.tsx` geändert (`git diff --stat 4de1be4..HEAD`); `navigation.rules.ts:10` hält „Rechnungen“ auf Unterseiten aktiv; Pflichtliste und Feldlängen von Firmendaten und Kunden passen zur Kopie; Anmelden und Registrieren antworten 200 mit `method="post"`.
- [x] Testsuite: `qa-suite.log`, 45 Dateien bestanden, 0 fehlgeschlagen; kein `.skip`/`.only`, keine Änderung an `vitest.config.mts`, `package.json`, `tsconfig.json`, ESLint-Konfiguration.
- Lücken in der Kette AC → Test: kein automatischer Test für AC-9, AC-11, EC-1, EC-5 (liegen in der Datenbank und sind in diesem Lauf direkt belegt); Seiten-Dateien unter `app/` haben keine Tests.

## E2E-Tests

- Status: **nicht gelaufen** (`/e2e-tests` für kritische Abläufe).

## Nicht geprüft in diesem Lauf

- [!] **AC-11, Weg über die Schnittstelle (offener Prüfpunkt (a) aus `design.md`):** Ob PostgREST den aufgeschobenen Fehler beim Abschluss der Transaktion als `23503` an die App gibt. Ohne Anmeldung kommt keine Anfrage bis zum Fremdschlüssel; ein Nutzer-Token gibt es nur über echte Anmeldung. Kommt ein anderer Code, bleibt der Kunde erhalten, aber statt des Grundes erscheint ein Dienstfehler. Von Hand: Kunde mit Rechnung löschen, die Meldung „Dieser Kunde hat Rechnungen und kann nicht gelöscht werden.“ muss erscheinen.
- [!] **Alle Seiten mit Anmeldung** (Liste, Formular, Ansicht, Druckansicht, „Seite nicht gefunden“) und damit der echte PostgREST-Lauf der Select-Strings mit eingebetteten Positionen und Steuerzeilen (`rechnungen.data.ts:19-29`): keine Sitzung möglich, ohne dauerhaft Daten in der einzigen Cloud-Datenbank anzulegen (ADR-001).
- [!] Echtes Rennen (EC-1), Doppelklick (EC-2), zweiter Tab (EC-4): kein Browser; Garantien in der Datenbank belegt.
- [!] Druckvorschau (A4, 50 Positionen, wiederholter Tabellenkopf, lange Texte), Responsiv bei 375/768/1440 px, Fokus nach Fehlern und nach „Entfernen“, Browser-Konsole, Cross-Browser: kein Browser; `/e2e-tests` oder ein Durchgang von Hand.
- [!] Rate Limiting, CSP/HSTS: siehe Sicherheit.
- [!] `[user]`-Aufgaben: keine in `tasks.md`.

## Gefundene Fehler

#### BUG-1: „Erneut versuchen“ stellt geänderte Eingaben ohne Bestätigungsdialog aus
- **Schwere:** Medium
- **Status:** Open
- **Class:** Ein Nebenpfad sendet ab, ohne den Bestätigungsdialog zu durchlaufen.
- **Kriterium:** AC-7, EC-3
- **Sweep:** `grep -rn "onClick={senden}" src/features` — 1 Treffer (`rechnung-formular.tsx:240`)
- **Schritte:**
  1. Formular ausfüllen, im Dialog bestätigen; das Speichern scheitert (Dienst nicht erreichbar).
  2. Kunde oder Positionen ändern, „Erneut versuchen“ wählen.
  3. Erwartet: Eine Rechnung entsteht nur nach dem Dialog mit dem dann gültigen Kunden und der dann gültigen Bruttosumme.
  4. Ist: `senden` schickt `getValues()` sofort ohne Dialog und ohne Prüfung im Browser (`rechnung-formular.tsx:79-84`); der Server prüft, stellt aber die geänderten Werte ohne Rückfrage aus. Die Rechnung ist danach fest.

#### BUG-2: Längengrenze zählt UTF-16-Einheiten statt Zeichen
- **Schwere:** Low
- **Status:** Open
- **Class:** Textlänge im Schema in UTF-16-Einheiten gemessen, in der Datenbank in Zeichen (`char_length`).
- **Kriterium:** AC-4
- **Sweep:** `grep -rnE "\.(beschreibung|einheit)\.length >|w\[feld\]\.length >" src/features/*/*.schema.ts` — 4 Treffer (`rechnung.schema.ts:66,73`, `kunden.schema.ts:29`, `firmendaten.schema.ts:36`)
- **Schritte:** Als Beschreibung 101 Emoji eingeben. Erwartet: angenommen (bis 200 Zeichen). Ist: „Höchstens 200 Zeichen.“, weil `'😀'.repeat(101).length` 202 ergibt; die Datenbank nähme 200 Emoji an.

#### BUG-3: „Rechnung schreiben“ zeigt beim Laden das Skeleton der Liste
- **Schwere:** Low
- **Status:** Open
- **Class:** Seite ohne eigene `loading.tsx` erbt die Ladeanzeige der übergeordneten Route in falscher Form (`docs/app-shell.md:62` verlangt die Form des Inhalts).
- **Kriterium:** Seitenmuster PROJ-2 (kein AC von PROJ-4)
- **Sweep:** `for f in $(find "src/app/(geschuetzt)" -name page.tsx); do [ -f "$(dirname "$f")/loading.tsx" ] || echo "$f"; done` — Treffer: `rechnungen/neu`, `kunden/neu`, `kunden/[id]/bearbeiten`, `firmendaten` hat eine. Nicht im Browser gesehen, Folgerung aus der Dateistruktur.
- **Schritte:** `/rechnungen/neu` bei langsamer Verbindung öffnen. Erwartet: Skeleton in Formularform. Ist (vermutet): Skeleton der Tabelle aus `rechnungen/loading.tsx`.

#### BUG-4: Tests tragen AC-/EC-Kennungen von Datenbank-Garantien im Namen, prüfen aber nur die Übersetzung einer nachgebildeten Antwort
- **Schwere:** Low
- **Status:** Open
- **Class:** Unit-Tests gegen eine nachgebildete Datenbank beanspruchen eine Garantie, die nur in der Datenbank liegt (RLS, Constraint, Sperre).
- **Kriterium:** AC-12, EC-2
- **Sweep:** `grep -nE "it\('.*(AC-9|AC-11|AC-12|EC-1|EC-2)[,)]" src/features/rechnungen/rechnungen.data.test.ts src/features/rechnungen/rechnungen.actions.test.ts` — 5 Treffer, davon 3 dieser Klasse (`data:86`, `data:158`, `actions:65`)
- **Schritte:** Ohne RLS oder ohne `unique (konto_id, absendekennung)` blieben diese Tests grün; die Zuordnung AC → Test sieht dadurch abgedeckter aus, als sie ist.

## Beobachtungen ohne Fehlerstatus

- Der Hauptknopf „Rechnung erstellen“ bleibt während der Anfrage beim Text und ist nur gesperrt; „Erstelle …“ zeigt nur der Dialog (`design.md` nennt es auch für den Knopf im Formular).
- `kundenFuerAuswahl()` hat keine Grenze; Supabase schneidet ab 1000 Kunden still ab (`rechnungen.data.ts:110`). Annahme der Spec: wenige hundert Kunden.
- `docs/app-shell.md:20-21` nennt noch „bis dahin Platzhalter aus PROJ-2“ (Verlaufstext).
- Meldet ein Prüfer: `firmendaten.land` erlaubt in der Datenbank 1 Zeichen, die Kopie auf der Rechnung verlangt 2; ein so gespeicherter Wert würde beim Ausstellen als Dienstfehler erscheinen. Nicht selbst nachgestellt; über die App sind nur gültige Länder wählbar.
- Hinweis: `service_role` hat auf den drei Tabellen kein SELECT; die App nutzt keinen Service-Schlüssel.

## Zusammenfassung

- **Akzeptanzkriterien:** 12/12 bestanden (Code, Tests und Datenbank), mit den oben genannten Teilen nicht geprüft (Browser, Sitzung)
- **Randfälle:** 9/9 bestanden, gleiche Einschränkung
- **Gefundene Fehler:** 4 (0 kritisch, 0 hoch, 1 mittel, 3 niedrig), Open: 4, Deferred: 0
- **Sicherheit:** 8 Prüfungen bestanden, 3 nicht geprüft (Rate Limiting, Brute Force nicht zutreffend, CSP/HSTS und XSS-Darstellung)
- **Produktionsreif:** NEIN, solange Fehler offen sind (kein kritischer oder hoher; Medium BUG-1 und drei niedrige auf Wunsch jetzt zu beheben)
- **Roter Beweis neuer Tests:** keine neuen Unit-Tests in diesem Lauf geschrieben; die Tests des Builds waren je Datei mindestens einmal rot (Build-Bericht).
