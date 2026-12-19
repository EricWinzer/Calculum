# QA-Ergebnisse PROJ-4: Rechnung schreiben

**Geprüft:** 2026-12-19 (Erstprüfung), 2026-12-19 (Nachprüfung nach dem Fix von BUG-1 bis BUG-4) und 2026-12-19 (zweite Nachprüfung nach dem Fix von BUG-5 bis BUG-8)
**App-URL:** http://localhost:3000 (`probe.kind: http`). Ohne Anmeldung erreichbar sind nur die Umleitungen; Seiten mit Sitzung ließen sich nicht abrufen (siehe „Nicht geprüft“).
**Prüfer:** QA Engineer (AI), drei `qa-engineer`-Läufe ohne Kenntnis des Builds (Akzeptanz, Sicherheit, Regression), zusammengeführt von der Hauptsitzung
**Umfang:** Erstprüfung `full`; Nachprüfung `re-verification` im Umfang des Diffs.
- Befehl: `git diff --stat 9b09465..HEAD` (9b09465 = Commit des ersten Berichts), 14 Dateien, +124 / −10 Zeilen.
- Geänderte Produktionsdateien (8): `rechnung-formular.tsx`, `rechnung.schema.ts`, `kunden.schema.ts`, `firmendaten.schema.ts`, `src/lib/formate/text.rules.ts`, drei neue `loading.tsx` (`rechnungen/neu`, `kunden/neu`, `kunden/[id]/bearbeiten`).
- Mehr als drei Dateien und gemeinsamer Code (Schemas von PROJ-1 und PROJ-3): volle Aufteilung in drei Läufe, begrenzt auf den Diff und die Angriffsziele der vier Fehler.
- Migration und Produktionsbuild nicht erneut gelaufen: `skipped — unchanged since 2026-12-19` (`git diff 9b09465..HEAD -- supabase/` ist leer; der Produktionsbuild gehört zu `/build`, `npm run check` lief dort grün).
- Alles, was der Diff nicht berührt, ist unten als „unverändert seit 2026-12-19, nicht erneut geprüft“ übernommen. Ein `[x]` ohne diesen Vermerk wurde in der Nachprüfung geprüft.
**Zweite Nachprüfung (`/build PROJ-4 deferred`, Commit `dc62604`):** `re-verification` im Umfang des Diffs.
- Befehl: `git diff --stat f10b58d..HEAD` (f10b58d = Commit des letzten Berichts), 8 Dateien, +116 / −14 Zeilen.
- Geänderte Produktionsdateien (3, nicht mehr): `rechnung-formular.tsx`, `src/app/(geschuetzt)/kunden/neu/loading.tsx`, `src/app/(geschuetzt)/kunden/[id]/bearbeiten/loading.tsx`. Dazu drei Testdateien, `design.md` und `INDEX.md`.
- Kein gemeinsamer Code, keine Migration, kein Eingriff in Rahmen oder Anmeldung: **ein** `qa-engineer`-Lauf mit allen drei Bereichen (Akzeptanz, Sicherheit, Regression), begrenzt auf den Diff und die Angriffsziele von BUG-5 bis BUG-8. Der Prüfer kannte den Build nicht.
- Migration: `skipped — unchanged since 2026-12-19` (`git diff --stat f10b58d..HEAD -- supabase/` ist leer). Produktionsbuild: gelaufen, weil der Diff App-Code berührt (`qa-build3.log`, Exit 0).
- Alles, was der Diff nicht berührt, gilt unverändert aus den früheren Prüfungen weiter und ist nicht erneut geprüft.
**Qualitätsstufe:** `prototype`

> Legende: `[x]` in diesem Lauf geprüft (mit Beleg) · `[ ] BUG` als fehlerhaft belegt · `[!] NOT VERIFIED` hier nicht prüfbar (mit Grund)

**Belege, die für alles gelten**
- Testsuite einmal vor den Läufen: `npm test` → `qa-suite.log`, 45 Dateien, 420 Tests, 0 Fehler.
- Testsuite der Nachprüfung, einmal vor den Läufen: `npm test` → `qa-suite2.log` (Scratchpad), 46 Dateien, 425 Tests, 0 Fehler, ohne `.skip`, `.only` oder `.todo`.
- Testsuite der zweiten Nachprüfung, einmal vor dem Lauf: `npm test` → `qa-suite3.log` (Scratchpad), 46 Dateien, 428 Tests, 0 Fehler, ohne `.skip`, `.only` oder `.todo`. Produktionsbuild: `npm run build` → `qa-build3.log`, Exit 0, 13 Routen.
- Datenbank: Alle Prüfungen der Funktion `rechnung_ausstellen`, der Rechenvektoren, der Zugriffsregeln und der Fremdschlüssel liefen als je ein `DO`-Block über `supabase db query --remote`, mit Testkonten nur innerhalb des Blocks, und brachen am Ende absichtlich ab. Danach: 0 Testkonten, 0 Rechnungen (`select count(*) from auth.users where email like 'qa-sec-%@example.invalid'` = 0). Die Funktion in der Datenbank ist dieselbe wie in der Migration (md5 von `prosrc` gleich).
- Ohne Anmeldung: `curl` auf `/rechnungen`, `/rechnungen/neu`, `/rechnungen/<uuid>`, `/rechnungen/<uuid>/druck`, `/rechnungen/abc/druck` → je 307 auf `/anmelden`.

## Akzeptanzkriterien

- [x] **AC-1 Liste:** Sortierung `erstellt_am desc`, `limit(501)` (`rechnungen.data.ts:81-85`), Spalten und Links, Hinweis bei mehr als 500, leerer Zustand mit Knopf (`rechnungen-liste.tsx:26-78`, `rechnungen/page.tsx:23-30`); `rechnungen-liste.test.tsx` (9), `rechnungen.data.test.ts:133,144`. [!] Gerenderte Liste mit Sitzung nicht abgerufen.
- [x] **AC-2 Voraussetzungen:** `neu/page.tsx:16-30`, `voraussetzungen.tsx:18-35`; `voraussetzungen.test.tsx` (3). Pflichtliste identisch mit der Datenbank: `firmendaten.rules.ts:8-16` ↔ Migration :211-220 (7 Angaben).
- [x] **AC-3 Formular-Vorbelegung:** `rechnung.schema.ts:144-152`, `rechnung-formular.tsx:180-198`; `rechnung-formular.test.tsx:107,119`. Zahlungsziel 91 → `eingabe_ungueltig` (Datenbank).
- [x] **AC-4 Positionen:** `rechnung.schema.ts:61-81`, `positionen-editor.tsx:52-53,158,177`; `positionen-editor.test.tsx` (11). Datenbank: 51/0 Positionen, 201 Zeichen, Einheit 21 Zeichen, Satz 16, Menge 0/negativ/mit Komma abgelehnt; 50 Positionen angenommen. Randfall Zeichenlänge: BUG-2 behoben, Nachprüfung: 200 Emoji angenommen, 201 abgelehnt in `rechnung.schema.test.ts` und per `tsx`-Probe in allen drei Schemas.
- [x] **AC-5 Summen:** BigInt-Rechnung `rechnung.rules.ts:48-76`; Datenbank gleiche Werte (0,5×0,01 → 0,01; 10×0,03 @19 % → 0,30/0,06/0,36; 0,335×3,00 @7 % → 1,01/0,07/1,08; gemischt 28,55/4,19/32,74); `rechnung.rules.test.ts:54-170`, `summen-vorschau.test.tsx`.
- [x] **AC-6 Prüfung vor dem Speichern (Nachprüfung, Wiederholen ohne Dialog bei ungültigen Werten: `rechnung-formular.test.tsx`):** `rechnung-formular.tsx:74-77`, Server prüft erneut `rechnungen.actions.ts:38-43`; `rechnung-formular.test.tsx:130,262`, `rechnungen.actions.test.ts:72`. [!] Markierung und Fokus im Browser.
- [x] **AC-7 Erstellen (Dialog nach „Erneut versuchen“ in der Nachprüfung geprüft, sonst unverändert seit 2026-12-19):** Dialog `rechnung-erstellen-dialog.tsx:41-55`; Nummern 20260001 ff. lückenlos (Datenbank); Server rechnet selbst, Zusatzfelder `summe_netto`/`nettosumme` im Aufruf werden ignoriert; Weiterleitung `rechnung-formular.tsx:88`. Nebenpfad „Erneut versuchen“: BUG-1 behoben, Nachprüfung: `rechnung-formular.tsx` ruft `pruefen` auf (Dialog), `onClick={senden}` hat 0 Treffer; `rechnung-formular.test.tsx` (Dialog nach „Erneut versuchen“, geänderte Werte, ungültige Werte ohne Dialog). Rest: BUG-5.
- [x] **AC-8 Kopie bleibt:** Datenbank: nach Änderung von Kunde und Firmendaten zeigt die Rechnung weiter die alten Angaben.
- [x] **AC-9 Unveränderbar:** Datenbank als Eigentümer: INSERT/UPDATE/DELETE auf allen drei Tabellen → 42501 (9×); `authenticated` hat nur SELECT; keine Route und keine Action zum Ändern oder Löschen (`find src/app -path '*rechnungen*'`).
- [x] **AC-10 Druckansicht (Inhalt):** `(druck)/layout.tsx:5-26`, `druck-leiste.tsx:11`, `rechnung-dokument.tsx`; `rechnung-dokument.test.tsx` (14), `druck-leiste.test.tsx` (3). [!] A4-Umbruch und Optik: kein Browser.
- [x] **AC-11 Kunde mit Rechnung nicht löschbar (Datenbank; Weg über die App: vom Nutzer am 2026-12-19 von Hand bestätigt, Meldung „Dieser Kunde hat Rechnungen und kann nicht gelöscht werden.“ erschien):** DELETE läuft durch, `set constraints all immediate` → 23503, Kunde bleibt; Bearbeiten gelingt. App-Kette `kunden.data.ts:117` → `kunden.actions.ts:164-169` → `kunde-loeschen-dialog.tsx:51`.
- [x] **AC-12 Fremde Daten:** Datenbank: Konto B sieht 0/0/0 Zeilen von A; fremder oder fehlender Kunde → `kunde_nicht_gefunden` in beide Richtungen; anonym 42501; ungültige Kennung → `notFound()` (`rechnungen.data.ts:96`, `[id]/page.tsx:17`, `druck/page.tsx:23`). [!] „Seite nicht gefunden“ mit Sitzung nicht abgerufen.

## Randfälle

- [x] **EC-1 gleichzeitig:** Garantie belegt: `for update` auf der Firmendaten-Zeile vor der Nummernvergabe (Migration :169, :249-253) und `unique (konto_id, rechnungsnummer)` (:58). [!] Echtes Rennen nicht ausgelöst (würde ein Konto dauerhaft anlegen).
- [x] **EC-2 Doppelklick:** `unique (konto_id, absendekennung)` (:57) mit Rückgabe (:172-178); Datenbank: zweiter Aufruf → `bereits_vorhanden`, gleiche Rechnung; Sperre `rechnung-formular.test.tsx:210`. [!] Doppelklick im Browser.
- [x] **EC-3 Speichern scheitert (Nachprüfung: „Erneut versuchen“ durchläuft Prüfung und Dialog, gleiche Absendekennung):** Eine Transaktion; erzwungener Fehler beim Schreiben hinterlässt 0 Zeilen, nächste Nummer ohne Lücke; Formular `rechnung-formular.test.tsx:177,199`.
- [x] **EC-4 Kunde weg / Firmendaten unvollständig:** Datenbank `kunde_nicht_gefunden`, `firmendaten_unvollstaendig` mit Liste; `rechnung-formular.test.tsx:226,243`. [!] Zweiter Tab.
- [x] **EC-5 Jahr:** 2025 → 20250001, danach 2026 → …, danach 2025 → 20250002; 2000 und 2099 gehen, 1999 abgelehnt; Laufnummer 9999 → `nummernkreis_voll`.
- [x] **EC-6 Rundung:** 0,005 → 0,01 (Datenbank, `rechnung.rules.test.ts:55`); Nettosumme gleich Summe der Zeilen.
- [x] **EC-7 Grenzen:** Menge 100000, Preis 1.000.000,00 abgelehnt; Höchstmenge × Höchstpreis und ein Cent über 99.999.999,99 → `summe_zu_gross`, genau die Grenze angenommen; Knopf gesperrt `rechnung-formular.test.tsx:293`.
- [x] **EC-8 Lange Texte (Code):** `[overflow-wrap:anywhere]` (`rechnung-dokument.tsx:41,64,142`), `truncate` mit `title` (`rechnungen-liste.tsx:63-66`); `rechnung-dokument.test.tsx:226`, `rechnungen-liste.test.tsx:85`. [!] Optik und Druck.
- [x] **EC-9 Keine leere USt-IdNr.-Zeile:** `rechnung-dokument.tsx:71`; `rechnung-dokument.test.tsx:175`; Datenbank: Privatperson hat `empfaenger_ust_idnr` NULL.

## Sicherheit (Stufe `prototype`)

Kontrollen: SEC-01, SEC-02, SEC-03, SEC-05, SEC-06.

**Nachprüfung (Diff 9b09465..HEAD): 9 Prüfungen bestanden, 6 nicht geprüft (`prototype`), kein neuer Fehler.**
- [x] Keine Geheimnisse im Diff, in Git (84 Commits) und im Client-Bundle.
- [x] „Erneut versuchen“ kann keine zweite Rechnung erzeugen: eine Absendekennung je Formular, `unique (konto_id, absendekennung)`, der Server prüft erneut (`rechnungen.actions.ts:38-43`).
- [x] Aufruf der Server Action mit der echten Kennung ohne Sitzung: 200 mit `x-action-redirect: /anmelden;push`, keine Daten.
- [x] `zeichenAnzahl` entspricht `char_length` der Datenbank für Rechnung, Kunden und Firmendaten; keine Schemagrenze liegt über einer Datenbankgrenze (Gegenprobe mit `tsx` im Scratchpad, nichts installiert).
- [x] Ohne Anmeldung 307 auf `/anmelden` für alle geschützten Routen, auch mit `RSC` und Prefetch.
- [x] Die neuen `loading.tsx` sind statisch und tragen keine Daten.
- [x] Formulare senden per POST.
- Beobachtung (kein Fehler, Entscheidung 8): Ging nur die Antwort verloren, existiert die Rechnung schon. Ändert der Nutzer dann Eingaben und bestätigt neu, liefert dieselbe Absendekennung die bereits erstellte Rechnung zurück, mit der Meldung „Rechnung … erstellt“. Das gab es schon vorher; der Dialog macht es sichtbarer.
- [!] Weiterhin nicht geprüft (`prototype`): Rate Limiting, CSP/HSTS, XSS-Darstellung im Browser, Brute Force (trifft nicht zu), Ablauf mit Sitzung, Cross-Browser.

**Erstprüfung (unverändert seit 2026-12-19, nicht erneut geprüft, der Diff berührt weder Migration, Zugriffsregeln noch Funktion):**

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

**Nachprüfung:**
- [x] PROJ-3 Kunden, Längengrenzen: `kunden.schema.ts` zählt jetzt wie die Datenbank (`char_length`, `20261218090000_kunden.sql:8-14`); Grenzen 100/100/60/254 und Meldung „Höchstens N Zeichen.“ unverändert; `tsx`-Probe: 100 Emoji angenommen, 101 abgelehnt; Formular und Server nutzen dasselbe Schema (`kunden-formular.tsx:42`, `kunden.actions.ts:61`).
- [x] PROJ-1 Firmendaten, Längengrenzen: `firmendaten.schema.ts` gegen `20261217122353_firmendaten.sql:6-18`; Probe: Firmenname 100/101, Fußzeile 500/501 mit Emoji, Fußzeile mit CRLF angenommen. Die Kopie in die Rechnung prüft mit denselben Grenzen (`20261218192737_rechnungen.sql:22-42`).
- [x] Neue `loading.tsx` stehen unter `(geschuetzt)` und werden in `<main>` des Layouts gerendert; kein zweiter Rahmen (`layout.tsx:23-26`); `role="status"` und `aria-label` im Muster von `kunden/loading.tsx`.
- [x] Ohne Anmeldung: `/rechnungen`, `/rechnungen/neu`, `/kunden`, `/kunden/neu`, `/kunden/<uuid>/bearbeiten`, `/firmendaten`, `/rechnungen/<uuid>` → 307 auf `/anmelden`; `/anmelden` und `/registrieren` → 200.
- [x] Testsuite `qa-suite2.log`: 46 Dateien, 425 Tests grün. `git diff 9b09465..HEAD -- '*.test.*'` entfernt nur drei `it(`-Titel, keine Assertion; keine Änderung an `vitest.config.mts`, `package.json`, ESLint.
- [x] Testqualität (roter Beweis der Nachprüfung): Der Stand von 9b09465 für `rechnung-formular.tsx` und `rechnung.schema.ts` plus `.length` statt `zeichenAnzahl` in einer Kopie von HEAD → 5 Tests rot (Emoji in `text.rules.test.ts` und `rechnung.schema.test.ts`, zwei neue Formular-Tests, der geänderte EC-3-Test), 28 grün. Keine Tautologie.
- Umbenannte Tests (`rechnungen.actions.test.ts:65`, `rechnungen.data.test.ts:86,158`): nur der Titel geändert, Rumpf unverändert; EC-2 und AC-12 bleiben an anderer Stelle verknüpft (`rechnung-formular.test.tsx:247`, `rechnungen.actions.test.ts:121`, `rechnungen.data.test.ts:153`).
- [!] Nicht geprüft: Kunden oder Firmendaten mit Emoji bis zur Grenze bis in die Datenbank speichern (keine Sitzung); Darstellung der Skeletons; angemeldete Kernabläufe von PROJ-1 bis PROJ-3 gegen die laufende App.

**Erstprüfung (unverändert seit 2026-12-19, nicht erneut geprüft):**
- [x] PROJ-1/2/3: PROJ-4 hat an bestehendem Code nur `rechnungen/page.tsx` geändert (`git diff --stat 4de1be4..HEAD`); `navigation.rules.ts:10` hält „Rechnungen“ auf Unterseiten aktiv; Pflichtliste und Feldlängen von Firmendaten und Kunden passen zur Kopie; Anmelden und Registrieren antworten 200 mit `method="post"`.
- [x] Testsuite: `qa-suite.log`, 45 Dateien bestanden, 0 fehlgeschlagen; kein `.skip`/`.only`, keine Änderung an `vitest.config.mts`, `package.json`, `tsconfig.json`, ESLint-Konfiguration.
- Lücken in der Kette AC → Test: kein automatischer Test für AC-9, AC-11, EC-1, EC-5 (liegen in der Datenbank und sind in diesem Lauf direkt belegt); Seiten-Dateien unter `app/` haben keine Tests.

## Zweite Nachprüfung (Diff `f10b58d..HEAD`)

- [x] **BUG-5 bis BUG-8:** alle geschlossen, siehe die Fehler unten; jeder Sweep liefert nur noch die genannten Ausnahmen.
- [x] **AC-3, AC-4, AC-5 (Formularebene):** `rechnung-formular.test.tsx:107,119,81-86`; Code `rechnung-formular.tsx:51-54,66-69,179-198`, vom Diff nicht berührt; `positionen-editor.tsx` und `summen-vorschau.tsx` nicht im Diff.
- [x] **AC-6:** kein Dialog bei ungültiger Eingabe (`:130`, `:221`) und bei zu großer Summe (`:236-252`). [!] Markierung und Fokus im Browser.
- [x] **AC-7:** Dialog, danach Senden, Weiterleitung, neue Werte nach „Erneut versuchen“ mit derselben Kennung (`:142-219`; `rechnung-formular.tsx:74-121,247`).
- [x] **EC-2 (Formularteil), EC-3, EC-7:** `disabled={laeuft || zuGross}` behält `laeuft` (`:245,:261`); `:177-201`, `:254-263`, `:265-279`, `:348-357`. Datenbankgarantien unverändert (kein Diff unter `supabase/`), nicht erneut geprüft.
- [x] **Roter Beweis je Testdatei:** Knopf „Erneut versuchen“ auf den alten Stand → 1 Test rot, 16 grün; `w[feld].length` statt `zeichenAnzahl` in beiden Schemas → je 1 neuer Test rot, 15 grün; danach wiederhergestellt, `git diff` leer. Keine Assertion abgeschwächt, kein `.skip`/`.only`/`.todo`, keine Änderung an `vitest.config.mts`, `package.json`, `tsconfig.json` oder der ESLint-Konfiguration.
- [x] **Sicherheit (`prototype`, SEC-01, SEC-03):** keine Geheimnisse im Diff (0 Treffer), in 87 Commits (nur das Wort `service_role` in Dokumenten) und im Client-Bundle (0 Dateien); der Diff fügt keine Route, Action oder Datenquelle hinzu; ohne Anmeldung 307 auf `/anmelden` für `/rechnungen/neu`, `/kunden/neu`, `/kunden/<uuid>/bearbeiten`, `/kunden/<uuid>`, `/kunden`, `/firmendaten`, `/rechnungen`, auch mit `RSC` und Prefetch; beide Formulare senden per POST.
- [x] **Regression:** Suite 428/428 (`qa-suite3.log`, drei Tests mehr als `qa-suite2.log`), Build Exit 0. PROJ-3 `kunden.schema.ts:30` und PROJ-1 `firmendaten.schema.ts:37` unverändert; die neuen Skeletons liegen unter `(geschuetzt)` ohne eigenen Rahmen; `/anmelden` und `/registrieren` 200. Features mit Status Deployed: keine.
- [!] **NOT VERIFIED:** alle Seiten mit Sitzung; Darstellung der neuen Skeletons und des gesperrten Knopfs, Responsiv bei 375/768/1440 px, Fokus, Konsole, Cross-Browser; implizites Absenden per Enter bei gesperrtem Hauptknopf (die Ausnahme von BUG-5, Zeile 132): nach HTML-Spezifikation sendet ein Formular mit gesperrtem Standardknopf nicht ab, jsdom umgeht das, nur im Browser prüfbar, und der Server lehnt mit `summe_zu_gross` ohnehin ab; Datenbankgarantien (EC-1 bis EC-3) nicht erneut geprüft; Sicherheitsprüfungen außerhalb von `prototype`.

## E2E-Tests

- Status: **geschrieben, noch nicht gegen ein Testkonto gelaufen.** Die Datei steht, Lint und Typprüfung sind grün. Im Lauf ohne Anmeldestand: 3 Tests scheitern mit der Meldung „Nicht angemeldet …“ (Prüfung, dass die Meldungen den richtigen Grund nennen), 1 Test ist bewusst übersprungen.
- Datei: `tests/PROJ-4-rechnung-schreiben.spec.ts`, Lauf: `npx playwright test tests/PROJ-4-rechnung-schreiben.spec.ts --project=chromium`
- Journeys (4 kritische Abläufe):
  - AC-6: Ungültige Eingabe öffnet keinen Dialog, nichts gespeichert. Schreibt nichts.
  - AC-1, AC-10: Liste zeigt eine Rechnung, Druckansicht ohne Navigation. Liest nur.
  - AC-11: Kunde mit Rechnung lässt sich nicht löschen, der Grund wird gezeigt. Löscht nichts.
  - AC-3 bis AC-7: Rechnung schreiben, Summe 23,80 € (2 × 10,00 € netto, 19 %). Schreibt eine echte Rechnung und läuft nur mit `E2E_RECHNUNG_ERSTELLEN=1`.
- Testkonto anlegen und Anmeldestand speichern (von Hand, einmalig): Die Anmeldung verlangt Turnstile, ein Browser-Test kommt dort nicht durch. Dann im Projektordner: `npx playwright codegen --save-storage=tests/.auth/konto.json http://localhost:3000/anmelden`. Im geöffneten Browser anmelden, Fenster schließen. Die Datei `tests/.auth/konto.json` enthält eine Sitzung und ist ignoriert; nicht weitergeben.
- Journey 1 einmal von Hand ausführen, damit Journey AC-1/AC-10 und AC-11 eine Rechnung finden.
- Entschieden (Weg 1): Handprüfung in Safari, weil die automatisierte Anmeldung an Turnstile scheitert (in Playwright-Chromium und WebKit, in Chrome von Eric; Safari funktioniert). Die Testdatei bleibt bereit, läuft aber nur mit einem Anmeldestand.
- **Ergebnis Handprüfung in Safari (2026-12-19, Eric):** alle vier Journeys bestanden. Journey 1 (AC-3 bis AC-7) und Journey 3 (AC-1, AC-10) mit echten Daten, Journey 2 (AC-6) und Journey 4 (AC-11) ohne Änderung der Daten. Beleg: Aussage des Nutzers, kein automatischer Lauf.
- Offen: Lauf der automatisierten Tests gegen das Testkonto, roter Beweis je Journey mit echten Daten. Das Projekt `Mobile Safari` aus `playwright.config.ts` braucht zusätzlich WebKit; ohne `--project=chromium` schlägt der Lauf deshalb fehl.

## Nicht geprüft in diesem Lauf

- [x] **AC-11, Weg über die Schnittstelle (Prüfpunkt (a) aus `design.md`): erledigt.** Der Nutzer hat am 2026-12-19 von Hand einen Kunden mit Rechnung gelöscht; die Meldung „Dieser Kunde hat Rechnungen und kann nicht gelöscht werden.“ erschien wie erwartet. Beleg: Aussage des Nutzers, `design.md` (Umsetzungshinweise, Commit `9928623`).
- [!] **Alle Seiten mit Anmeldung** (Liste, Formular, Ansicht, Druckansicht, „Seite nicht gefunden“) und damit der echte PostgREST-Lauf der Select-Strings mit eingebetteten Positionen und Steuerzeilen (`rechnungen.data.ts:19-29`): keine Sitzung möglich, ohne dauerhaft Daten in der einzigen Cloud-Datenbank anzulegen (ADR-001).
- [!] Echtes Rennen (EC-1), Doppelklick (EC-2), zweiter Tab (EC-4): kein Browser; Garantien in der Datenbank belegt.
- [!] Druckvorschau (A4, 50 Positionen, wiederholter Tabellenkopf, lange Texte), Responsiv bei 375/768/1440 px, Fokus nach Fehlern und nach „Entfernen“, Browser-Konsole, Cross-Browser: kein Browser; `/e2e-tests` oder ein Durchgang von Hand.
- [!] Rate Limiting, CSP/HSTS: siehe Sicherheit.
- [!] `[user]`-Aufgaben: keine in `tasks.md`.

## Gefundene Fehler

#### BUG-1: „Erneut versuchen“ stellt geänderte Eingaben ohne Bestätigungsdialog aus
- **Schwere:** Medium
- **Status:** Fixed (2026-12-19, nachgeprüft)
- **Class:** Ein Nebenpfad sendet ab, ohne den Bestätigungsdialog zu durchlaufen.
- **Kriterium:** AC-7, EC-3
- **Sweep:** `grep -rn "onClick={senden}" src/features` — vorher 1 Treffer (`rechnung-formular.tsx:240`), Nachprüfung: 0 Treffer (Fix `c5d96f8`; ein neuer Rest dieser Klasse steht als BUG-5)
- **Schritte:**
  1. Formular ausfüllen, im Dialog bestätigen; das Speichern scheitert (Dienst nicht erreichbar).
  2. Kunde oder Positionen ändern, „Erneut versuchen“ wählen.
  3. Erwartet: Eine Rechnung entsteht nur nach dem Dialog mit dem dann gültigen Kunden und der dann gültigen Bruttosumme.
  4. Ist: `senden` schickt `getValues()` sofort ohne Dialog und ohne Prüfung im Browser (`rechnung-formular.tsx:79-84`); der Server prüft, stellt aber die geänderten Werte ohne Rückfrage aus. Die Rechnung ist danach fest.

#### BUG-2: Längengrenze zählt UTF-16-Einheiten statt Zeichen
- **Schwere:** Low
- **Status:** Fixed (2026-12-19, nachgeprüft)
- **Class:** Textlänge im Schema in UTF-16-Einheiten gemessen, in der Datenbank in Zeichen (`char_length`).
- **Kriterium:** AC-4
- **Sweep:** `grep -rnE "\.(beschreibung|einheit)\.length >|w\[feld\]\.length >" src/features/*/*.schema.ts` — vorher 4 Treffer (`rechnung.schema.ts:66,73`, `kunden.schema.ts:29`, `firmendaten.schema.ts:36`), Nachprüfung: 0 Treffer; die Prüfung nutzt `zeichenAnzahl` (`text.rules.ts`)
- **Schritte:** Als Beschreibung 101 Emoji eingeben. Erwartet: angenommen (bis 200 Zeichen). Ist: „Höchstens 200 Zeichen.“, weil `'😀'.repeat(101).length` 202 ergibt; die Datenbank nähme 200 Emoji an.

#### BUG-3: „Rechnung schreiben“ zeigt beim Laden das Skeleton der Liste
- **Schwere:** Low
- **Status:** Fixed (2026-12-19, nachgeprüft; Form der Kundenformulare siehe BUG-8)
- **Class:** Seite ohne eigene `loading.tsx` erbt die Ladeanzeige der übergeordneten Route in falscher Form (`docs/app-shell.md:62` verlangt die Form des Inhalts).
- **Kriterium:** Seitenmuster PROJ-2 (kein AC von PROJ-4)
- **Sweep:** `for f in $(find "src/app/(geschuetzt)" -name page.tsx); do [ -f "$(dirname "$f")/loading.tsx" ] || echo "$f"; done` — vorher Treffer: `rechnungen/neu`, `kunden/neu`, `kunden/[id]/bearbeiten`; Nachprüfung: 0 Treffer, alle 8 Seiten unter `(geschuetzt)` haben eine `loading.tsx`. Nicht im Browser gesehen, Folgerung aus der Dateistruktur.
- **Schritte:** `/rechnungen/neu` bei langsamer Verbindung öffnen. Erwartet: Skeleton in Formularform. Ist (vermutet): Skeleton der Tabelle aus `rechnungen/loading.tsx`.

#### BUG-4: Tests tragen AC-/EC-Kennungen von Datenbank-Garantien im Namen, prüfen aber nur die Übersetzung einer nachgebildeten Antwort
- **Schwere:** Low
- **Status:** Fixed (2026-12-19, nachgeprüft)
- **Class:** Unit-Tests gegen eine nachgebildete Datenbank beanspruchen eine Garantie, die nur in der Datenbank liegt (RLS, Constraint, Sperre).
- **Kriterium:** AC-12, EC-2
- **Sweep:** `grep -nE "it\('.*(AC-9|AC-11|AC-12|EC-1|EC-2)[,)]" src/features/rechnungen/rechnungen.data.test.ts src/features/rechnungen/rechnungen.actions.test.ts` — vorher 5 Treffer, davon 3 dieser Klasse (`data:86`, `data:158`, `actions:65`); Nachprüfung: 2 Treffer, beide die benannten Ausnahmen (AC-12 und EC-2 in Tests, die nur die Übersetzung der Antwort prüfen und das im Namen sagen)
- **Schritte:** Ohne RLS oder ohne `unique (konto_id, absendekennung)` blieben diese Tests grün; die Zuordnung AC → Test sieht dadurch abgedeckter aus, als sie ist.

#### BUG-5: „Erneut versuchen“ öffnet den Dialog auch bei zu großer Bruttosumme
- **Schwere:** Low
- **Status:** Fixed (2026-12-19, nachgeprüft)
- **Nachprüfung:** Sweep nach dem Fix: 2 Treffer, beide gesperrt (Zeile 132 über den Hauptknopf `:261`, Zeile 247 mit `disabled={laeuft || zuGross}` und `aria-describedby`); Klassen-Sweep über alle Sendepfade `grep -rnE "onClick=\{(pruefen|senden)\}|beiBestaetigung=|type=\"submit\"" src/features/rechnungen/`: 3 Treffer im Produktionscode, kein Pfad ohne die Sperre. Test `rechnung-formular.test.tsx:236-252`, ohne den Fix rot.
- **Class:** Ein Sendepfad hat nicht dieselben Sperren wie der Hauptknopf.
- **Kriterium:** AC-6, EC-7
- **Sweep:** `grep -nE "(onClick|onSubmit)=\{pruefen\}" src/features/rechnungen/rechnung-formular.tsx` — 2 Treffer; Zeile 132 (Formular) ist über den gesperrten Hauptknopf geschützt, Zeile 241 („Erneut versuchen“) hat nur `disabled={laeuft}`, nicht `zuGross`.
- **Schritte:** Formular mit Summe über 99.999.999,99 ausfüllen, Speichern scheitern lassen, „Erneut versuchen“ wählen. Erwartet: keine Rückfrage. Ist: der Dialog öffnet sich, der Server lehnt mit `summe_zu_gross` ab. Es wird nichts gespeichert; der Fehler gab es schon vor dem Fix.

#### BUG-6: `design.md` beschreibt „Erneut versuchen“ noch ohne Dialog
- **Schwere:** Low
- **Status:** Fixed (2026-12-19, nachgeprüft)
- **Nachprüfung:** Sweep nach dem Fix: 0 Treffer; `design.md:393-396` beschreibt Prüfung, Dialog, dieselbe Kennung und die Sperre.
- **Class:** Dokument beschreibt den Stand vor einem Fix.
- **Kriterium:** keines (Dokumentation)
- **Sweep:** `grep -n "ohne neuen Dialog" features/PROJ-4-rechnung-schreiben/design.md` — 1 Treffer (Umsetzungshinweise, um Zeile 394)
- **Schritte:** Die Annahme „sendet sofort, ohne neuen Dialog, die aktuellen Werte“ lesen und mit `rechnung-formular.tsx` vergleichen.

#### BUG-7: Längengrenzen von Kunden und Firmendaten ohne Test an der Grenze und mit Mehrbyte-Zeichen
- **Schwere:** Low
- **Status:** Fixed (2026-12-19, nachgeprüft)
- **Nachprüfung:** Sweep nach dem Fix: Emoji-Treffer 4 und 4 (vorher 0 und 0); Tests an der Grenze `kunden.schema.test.ts:49-55`, `firmendaten.schema.test.ts:48-54`. Mit `.length` im Schema rot, mit `zeichenAnzahl` grün; Grenzen entsprechen der Datenbank.
- **Class:** Längenprüfung nur mit ASCII und nur auf der abgelehnten Seite getestet.
- **Kriterium:** keines (Testlücke; Verhalten in der Nachprüfung per Probe belegt)
- **Sweep:** `grep -cE "😀" src/features/kunden/kunden.schema.test.ts src/features/firmendaten/firmendaten.schema.test.ts` — 0 und 0; `grep -cE "repeat\(" …` — 3 und 1 Treffer
- **Schritte:** `kunden.schema.test.ts:40-42` und `firmendaten.schema.test.ts:49` lesen. Die Tests bleiben mit `.length` und mit `zeichenAnzahl` gleichermaßen grün; ein Rückfall auf `.length` würde dort nicht auffallen.

#### BUG-8: Lade-Skeleton der Kundenformulare passt nicht zur Form der Seite
- **Schwere:** Low
- **Status:** Fixed (2026-12-19, nachgeprüft)
- **Nachprüfung:** Sweep nach dem Fix: 0 Treffer. Beide Skeletons stimmen mit `kunden-formular.tsx:116-221` überein (`max-w-2xl`, Kundenart, vier Feldzeilen, Raster mit zwei Feldern, Knopfzeile). Optik nicht geprüft (kein Browser).
- **Class:** Skeleton nicht aus dem Aufbau der Zielseite abgeleitet (`docs/app-shell.md:62`).
- **Kriterium:** Seitenmuster PROJ-2 (kein AC von PROJ-4)
- **Sweep:** `grep -L "max-w-2xl" "src/app/(geschuetzt)/kunden/neu/loading.tsx" "src/app/(geschuetzt)/kunden/[id]/bearbeiten/loading.tsx" "src/app/(geschuetzt)/firmendaten/loading.tsx"` — 2 Treffer (die beiden Kunden-Skeletons)
- **Schritte:** Die Skeletons mit `kunden-formular.tsx:116-220` vergleichen. Das Formular ist `max-w-2xl` breit, hat drei Gruppen ohne Karten und eine Knopfzeile; die Skeletons sind volle Breite mit zwei großen Blöcken, ohne Knopfzeile. Optische Wirkung nicht geprüft (kein Browser).

## Beobachtungen ohne Fehlerstatus

- Der Hauptknopf „Rechnung erstellen“ bleibt während der Anfrage beim Text und ist nur gesperrt; „Erstelle …“ zeigt nur der Dialog (`design.md` nennt es auch für den Knopf im Formular).
- `kundenFuerAuswahl()` hat keine Grenze; Supabase schneidet ab 1000 Kunden still ab (`rechnungen.data.ts:110`). Annahme der Spec: wenige hundert Kunden.
- `docs/app-shell.md:20-21` nennt noch „bis dahin Platzhalter aus PROJ-2“ (Verlaufstext).
- Meldet ein Prüfer: `firmendaten.land` erlaubt in der Datenbank 1 Zeichen, die Kopie auf der Rechnung verlangt 2; ein so gespeicherter Wert würde beim Ausstellen als Dienstfehler erscheinen. Nicht selbst nachgestellt; über die App sind nur gültige Länder wählbar.
- Hinweis: `service_role` hat auf den drei Tabellen kein SELECT; die App nutzt keinen Service-Schlüssel.
- Nachprüfung: `konto.schema.ts:13` (`.max(72)`) zählt UTF-16-Einheiten, und bcrypt zählt Bytes; das ist PROJ-1, nicht im Diff, nicht geprüft.
- Nachprüfung: Die Druckansicht `(druck)/rechnungen/[id]/druck` hat keine `loading.tsx`; sie liegt außerhalb des geschützten Rahmens und ist kein Seitenmuster-Verstoß.

- Zweite Nachprüfung, vom Prüfer gemeldet und nicht selbst nachgestellt: `design.md:330` (Entscheidung 17) nennt noch „Klarstellung offen“, obwohl die Frage seit 2026-12-19 erledigt ist (historischer Eintrag, gleiche Art wie BUG-6); in `design.md:347-349` ist Prüfpunkt (a) bis (d) nicht abgehakt, (a) ist laut diesem Bericht bestätigt.
- Zweite Nachprüfung: Das Skeleton „Kunde bearbeiten“ zeigt in der Gruppe Kundenart zwei Optionen, die echte Seite im Bearbeiten-Modus nur eine Textzeile (`kunden-formular.tsx:119-123`); rein kosmetisch, kein Fehlerstatus.

## Zusammenfassung

- **Akzeptanzkriterien:** 12/12 bestanden (Code, Tests und Datenbank); AC-11 jetzt auch über die App von Hand bestätigt. Nicht geprüft bleiben die Teile mit Sitzung und Browser.
- **Randfälle:** 9/9 bestanden, gleiche Einschränkung
- **Gefundene Fehler:** 8 insgesamt (0 kritisch, 0 hoch, 1 mittel, 7 niedrig). Fixed: 8 (BUG-1 bis BUG-4 in der ersten, BUG-5 bis BUG-8 in der zweiten Nachprüfung, beide nachgeprüft). Deferred: 0. Open: 0. Die zweite Nachprüfung fand keinen neuen Fehler.
- **Sicherheit:** zweite Nachprüfung 5 Prüfungen bestanden (Geheimnisse im Diff, in Git und im Bundle, Anmeldeschutz der betroffenen Routen, keine neue Angriffsfläche, POST), die übrigen `prototype` nicht geprüft; kein neuer Fehler. Erste Nachprüfung und Erstprüfung unverändert gültig.
- **Produktionsreif:** JA, ohne offenen Fehler. Mit den unten genannten nicht geprüften Teilen: Seiten mit Anmeldung bei 375/768/1440 px, Browser-Konsole, Druckvorschau A4 mit 50 Positionen und langen Texten, Cross-Browser, Rate Limiting, CSP/HSTS. Es ist kein Fehler offen oder aufgeschoben.
- **Roter Beweis neuer Tests:** Die zweite Nachprüfung hat keine neuen Unit-Tests geschrieben; die drei neuen Tests des Fixes waren je Datei rot gegen den alten Stand (siehe „Zweite Nachprüfung“). In der ersten Nachprüfung wurden keine neuen Unit-Tests geschrieben. Der Beweis der Tests des Fixes steht unter Regression (5 rot gegen den alten Code); die Tests des Builds waren je Datei mindestens einmal rot (Build-Bericht).
