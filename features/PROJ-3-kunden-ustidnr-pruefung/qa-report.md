# QA-Bericht PROJ-3: Kunden & USt-IdNr.-Prüfung

**Geprüft:** 2026-12-18
**App-URL:** `http://localhost:3000` (Dev-Server, `probe.kind: http`). Es standen **weder Anmeldedaten noch ein Browser** zur Verfügung, und in die einzige Cloud-Datenbank (ADR-001) durfte nichts geschrieben werden. Deshalb konnte **keine angemeldete Seite beobachtet werden**. Beobachtet wurde nur der abgemeldete Zustand per `curl`. Alles andere ist durch Code, Schema und Tests belegt, nicht durch Ansehen.
**Prüfer:** QA Engineer (KI), drei unabhängige Prüfläufe (Akzeptanz, Sicherheit, Regression), zusammengeführt von der Hauptsitzung
**Umfang:** `full` (erste Prüfung). Suite einmal vorab: `npm test` → 33 Dateien, 214 Tests grün. Danach kam ein QA-Test hinzu; nur diese Datei lief erneut (`kunden.data.test.ts`, 10 von 10 grün), die ganze Suite nicht.
**Qualitätsstufe:** `prototype` (nur Geheimnisse, Git-Verlauf und Zugangsdaten in der URL sind Pflicht; zusätzlich wurde Row Level Security gelesen, weil das PRD sie vorschreibt).

> Legende: `[x]` in diesem Lauf belegt (Beleg steht in der Zeile) · `[ ] BUG` als fehlerhaft belegt · `[!] NOT VERIFIED` nicht prüfbar, mit Grund
> **„Code/Test“** heißt: Die Logik ist im Code (Datei:Zeile) und durch einen gelesenen Test belegt, die Seite selbst wurde nicht angesehen.

## Akzeptanzkriterien

- [x] **AC-1** Liste mit Spalten, Status, Sortierung — `kunden-liste.tsx:47-75`, `kunden.rules.ts:27-33,68-70`, `kunden/page.tsx:23-30`; Tests `kunden-liste.test.tsx:21`, `ustidnr-status.test.tsx:5` (Code/Test)
- [x] **AC-2** Leerer Zustand mit Knopf — `kunden-liste.tsx:20-31`, `kunden-liste.test.tsx:53` (Code/Test)
- [x] **AC-3** Suche über Name und Ort, „Kein Kunde gefunden.“ — `kunden.rules.ts:73-79`, `kunden-liste.tsx:44-45`, `kunden-liste.test.tsx:39,46` (Code/Test)
- [x] **AC-4** Klick auf Zeile öffnet Kunde mit Angaben, Status, Verlauf, Bearbeiten, Löschen — `kunden-liste.tsx:58-63`, `[id]/page.tsx:35-87` (nur Code; die Detailseite hat keinen Test)
- [x] **AC-5** Hinweisleiste, Ladezustand, Fehlerzustand — `FirmendatenHinweis` in `kunden/page.tsx:18`, `neu/page.tsx:15`, `[id]/page.tsx:34`, `bearbeiten/page.tsx:19`; `loading.tsx`; `(geschuetzt)/error.tsx:7-12` (nur Code)
- [x] **AC-6** Anlegen mit Pflichtfeldern — `kunden.schema.ts:32-36`, `kunden-formular.test.tsx:44`, `kunden.schema.test.ts:20` (Code/Test)
- [x] **AC-7** Privatperson ohne USt-IdNr.-Feld — `kunden-formular.tsx:135,178,103`, `kunden.schema.ts:50-51`, DB-Regel `20261218090000_kunden.sql:18`; `kunden-formular.test.tsx:81,88` (Code/Test)
- [x] **AC-8** Alle Feldfehler auf einmal, kein Speichern — `kunden.schema.ts:23-67`, `kunden.actions.ts:87-88`; Probe: leeres Formular → 7 Feldfehler; `kunden.actions.test.ts:64`
- [x] **AC-9** Erfolg zeigt „Kunde gespeichert.“ und öffnet den Kunden — `kunden-formular.tsx:55-57`, `kunden.actions.ts:93`; `kunden-formular.test.tsx:44` (Code/Test)
- [x] **AC-10** Ändern, Kundenart fest — `kunden-formular.tsx:110-114`, `kunden.actions.ts:105-107`, `kunden.data.ts:98`, Spaltenrecht Migration `:34-35`; `kunden.actions.test.ts:106`, `kunden.data.test.ts:58` (Code/Test)
- [x] **AC-11** USt-IdNr. wird vereinheitlicht — `ust-idnr.rules.ts:7-9`, `kunden.schema.ts:17`; Probe mit geschütztem Leerzeichen und Tab; `kunden.schema.test.ts:49`
- [x] **AC-12** Hinweis auf doppelte USt-IdNr. mit Namen, Speichern bleibt möglich — `[id]/page.tsx:28,49-56`, `kunden.data.ts:73-83`, Index nicht eindeutig `Migration:24`; **neuer QA-Test** `kunden.data.test.ts` („AC-12“), rot geprüft (Gegenprobe: Ausschluss des eigenen Kunden entfernt und Treffer gekürzt → Test schlägt fehl)
- [!] **AC-14** Löschen bei vorhandener Rechnung gesperrt — Code vorhanden (`kunden.data.ts:116` übersetzt 23503, `kunde-loeschen-dialog.tsx:51,85` sperrt), nur mit Mocks getestet. Laut Spec erst mit PROJ-4 prüfbar, weil es vorher keine Rechnungen gibt.
- [x] **AC-13** Löschen mit Rückfrage, Verlauf wird mit gelöscht — `kunde-loeschen-dialog.tsx:41-90`, Kaskade Migration `:93-94`; `kunde-loeschen-dialog.test.tsx:38,45,54` (Code/Test)
- [x] **AC-15** Prüfung nach dem Speichern, Ergebnis mit Zeitpunkt — `kunden.actions.ts:90-92`, `ustidnr-karte.tsx:62-65`, `kunden.rules.ts:81-93` (Europe/Berlin); `kunden.actions.test.ts:51`, `ustidnr-karte.test.tsx:37`; Live-Antwort von VIES auf eine Dummy-Nummer → „Ungültig“ (Probe)
- [x] **AC-16** „Erneut prüfen“, neueste Prüfung gilt — `kunden.actions.ts:121-133`, `ustidnr-karte.tsx:32-48`, `kunden.rules.ts:46-56`; `kunden.actions.test.ts:126`, `ustidnr-karte.test.tsx:69` (Code/Test)
- [x] **AC-17** Wartezeit höchstens 10 s, „Prüfe …“ — `vies.integration.ts:7,54`; gemessen: keine Antwort → `nicht_pruefbar/zeitueberschreitung` nach **10013 ms**; `ustidnr-karte.tsx:74-76`, `ustidnr-karte.test.tsx:79`. **Zwei Abweichungen, siehe BUG-2 und BUG-4.**
- [x] **AC-18** VIES-Ausfall verhindert das Speichern nie — `kunden.actions.ts:90-92`, `vies.integration.ts:56-62,66-68`; `kunden.actions.test.ts:71`, `vies.integration.test.ts:39,46`. Ausnahme: ein Ausfall von Supabase zwischen den zwei Schreibschritten, siehe BUG-3.
- [x] **AC-19** „Nicht prüfbar“ mit passendem Grund — `vies.integration.ts:27-28,45`, Texte `kunden.rules.ts:39-40`; `vies.integration.test.ts:25,54`. **Hinweis zur Spec:** Die zweite Hälfte („VIES deckt das Präfix nicht ab“) ist über die Oberfläche nicht erreichbar, weil das Schema jedes Präfix außerhalb der EU vorher ablehnt (Probe: CHE…, XI…, GR… → Feldfehler, EC-10). Der Code-Zweig existiert. Das ist ein Widerspruch in der Spec, kein Programmfehler.
- [x] **AC-20** Status wird berechnet, neue Nummer ohne Prüfung → „Noch nicht geprüft“ — `kunden.rules.ts:46-61`, `kunden.actions.ts:111-114`; Probe aller drei Fälle; `kunden.rules.test.ts:21,24,35`
- [x] **AC-21** Drosselung 10 pro Minute und Konto — `ustidnr-drosselung.ts:9-22`, `ustidnr-drosselung.rules.ts:1-7`, `kunden.actions.ts:74`; Probe: 12 Versuche → 10 frei, dann gesperrt, nach dem Fenster wieder frei; `ustidnr-drosselung.test.ts:9,27`, `kunden.actions.test.ts:77`. Die elfte Prüfung in einer echten Sitzung wurde nicht beobachtet. Der Zähler liegt im Arbeitsspeicher und gilt je Server-Instanz (Entscheidung im Design).
- [x] **AC-22** Verlauf, neueste zuerst — `pruefverlauf.tsx:28-37`, `kunden.data.ts:67`; `ustidnr-karte.test.tsx:129`, `kunden.rules.test.ts:74,81`
- [x] **AC-23** Verlauf unveränderlich — Migration `:103-105` (nur `select` und `insert` auf einzelne Spalten, keine Update- oder Delete-Policy). Der Versuch mit dem Nutzerschlüssel direkt bei Supabase fehlt, siehe NOT VERIFIED.
- [x] **AC-24** Verlauf wird mit dem Kunden gelöscht — Migration `:93-94` (`on delete cascade`)
- [x] **AC-25** Abgemeldet kein Zugriff — **Laufzeit:** `curl -i` auf `/kunden`, `/kunden/neu`, `/kunden/<uuid>`, `/kunden/<uuid>/bearbeiten`, `/kunden/keine-uuid`, `/kunden?x=1` → jeweils `307 location: /anmelden`; auch mit Header `RSC: 1` und mit falschem Cookie; `/kunden/x.png` → 307 über den Layout-Schutz; `curl -L /kunden` landet auf „Anmelden · Calculum“ ohne Kundeninhalt. Code `proxy.ts:14`, `zugang.ts:15-21`.
- [x] **AC-26** Nur eigene Kunden sichtbar — Row-Level-Security-Policies Migration `:37-56,107-115` (`to authenticated`, `auth.uid() = konto_id`), App nutzt nur die Nutzersitzung (`server.ts:11-13`), fremde Kennung → `notFound()` (`[id]/page.tsx:22-23`). **Laufzeit mit zweitem Konto fehlt**, siehe NOT VERIFIED.

**Ergebnis Akzeptanz:** 25 von 26 Kriterien durch Code, Test oder Schema belegt (nur AC-25 zusätzlich zur Laufzeit); **AC-14 NOT VERIFIED** (laut Spec erst mit PROJ-4 prüfbar). **Keine einzige angemeldete Seite wurde angesehen.**

## Randfälle

- [x] **EC-1** VIES nicht erreichbar → Eintrag „nicht prüfbar“, Knopf wieder frei — `vies.integration.ts:56-73`, `kunden.actions.ts:76-78`, `ustidnr-karte.tsx:74`; `vies.integration.test.ts:39`, `kunden.actions.test.ts:71`
- [x] **EC-2** Doppelter Abruf in derselben Sekunde (Garantie) — `unique (kunde_id, abruf_sekunde)` Migration `:88-89,95`, `abgerufen_am` für Nutzer nicht schreibbar `:105`, `kunden.data.ts:137`, `kunden.actions.ts:80-81`; `kunden.data.test.ts:81`. Kleine Abweichung vom Design: Bei „doppelt“ gibt die Aktion ihr eigenes VIES-Ergebnis zurück, nicht den vorhandenen Eintrag. Ohne sichtbare Folge. Den Fall testet keine Aktion.
- [ ] **EC-3** Kunde in anderem Tab gelöscht, während die Prüfung läuft: **Garantie hält** (Fremdschlüssel Migration `:93-94`, `kunden.data.ts:138`, es wird nichts gespeichert), aber **BUG-1**: Die Meldung „Dieser Kunde existiert nicht mehr“ verschwindet.
- [x] **EC-4** Nummer geändert, während die Prüfung läuft — `kunden.rules.ts:51-53` (nur Prüfungen zur heutigen Nummer zählen, Status wird nicht gespeichert); `kunden.rules.test.ts:35`
- [x] **EC-5** Gleichzeitiges Speichern, der letzte Stand gilt — `kunden.data.ts:95-107` (keine Versionsprüfung, so in der Spec entschieden). Kein eigener Test.
- [x] **EC-6** Sitzung abgelaufen → Anmeldeseite — erste Anweisung jeder Aktion `angemeldetenNutzerHolen()` (`kunden.actions.ts:86,100,123,138`, `zugang.ts:20`), Clients reichen die Weiterleitung weiter; `kunden.actions.test.ts:88`. Mit echter abgelaufener Sitzung nicht geprüft.
- [!] **EC-7** Sehr langer Name wird gekürzt — Code `kunden-liste.tsx:59,65` (`max-w-64 truncate`). **Braucht Browser.** Risiko: `max-width` auf Tabellenzellen wirkt in der automatischen Tabellenbreite meist nicht, dann scrollt die Tabelle waagrecht statt zu kürzen.
- [x] **EC-8** Privatperson hat keine Prüfung — `ustidnr-karte.tsx:56-60,73`, `kunden.rules.ts:50`, `kunden.actions.ts:126-128`; `ustidnr-karte.test.tsx:62`, `kunden.actions.test.ts:130`
- [x] **EC-9** Ungültige Eingabe löst weder Speichern noch VIES-Abruf aus — `kunden.actions.ts:87-88`; `kunden.actions.test.ts:64`
- [x] **EC-10** Unternehmen ohne EU-Nummer, Nicht-EU-Präfix wird abgelehnt — `laender.rules.ts`, `ust-idnr.rules.ts:12-17`; Probe CHE…, XI…, GR… → Feldfehler; `kunden.schema.test.ts:54`

## Sicherheitsprüfung (`quality: prototype`)

Pflichtumfang bei `prototype` ist Geheimnisse, Git-Verlauf und Zugangsdaten in der URL. Row Level Security wurde zusätzlich **statisch** gelesen (PRD: Pflicht).

- [x] **Geheimnisse im Build** (SEC-01) — Muster (`service_role`, `sb_secret_`, Schlüssel, JWT, `supabase.co`) über `.next/static`, `.next/dev/static` und die 25 ausgelieferten Skripte von `/anmelden` (6,5 MB) → 0 Treffer; nur `NEXT_PUBLIC_*` gelangt zum Client, der Supabase-Client läuft nur auf dem Server (`server.ts:4` `server-only`)
- [x] **Geheimnisse im Quellcode** (SEC-01) — `git ls-files | xargs grep` → einziger Treffer ist ein Kommentar in `supabase/config.jsonc:25`; `.env*` und `.next/` sind ignoriert (`git check-ignore`)
- [x] **Geheimnisse im Git-Verlauf** (SEC-01) — `git log -p main..HEAD` und `git log -p --all` → 0 Treffer; keine Env- oder Schlüsseldatei je hinzugefügt
- [x] **Zugangsdaten und personenbezogene Daten nicht in der URL** (SEC-05) — `kunden-formular.tsx:107` `method="post"` mit `handleSubmit` (:47); Suchfeld filtert nur im Client
- [x] **Authentifizierung** — siehe AC-25 (307 auf `/anmelden`, 5 Pfade plus Varianten)
- [x] **Row Level Security statisch** (SEC-03, ADR-002) — beide Tabellen mit RLS (`Migration:26,100`), `anon` und `authenticated` ohne Tabellenrechte (`:30,:103`), Policies `to authenticated` mit `auth.uid() = konto_id`; Verlauf ohne Update und Delete; fremde `kunde_id` scheitert am zusammengesetzten Fremdschlüssel (`:93-94`, gleiche Antwort ob fremder Kunde existiert oder nicht)
- [x] **Eingabeprüfung am Server** (SEC-02) — `kundeSchema.safeParse` vor jedem Schreibzugriff (`kunden.actions.ts:57,87,105`), IDs mit `z.uuid()`, Längen und Wertelisten zusätzlich in der DB
- [x] **Keine Einschleusung in die VIES-Adresse** — feste Basis-URL, Präfix aus fester Liste, Rest `^[A-Z0-9]{2,12}$` und `encodeURIComponent` (`vies.integration.ts:6,45,47,51`)
- [x] **Keine sensiblen Felder in Antworten** — `konto_id` nicht in `SPALTEN` (`kunden.data.ts:8-9`), kein `innerHTML` im Feature
- [!] **Brute Force, Konten-Aufzählung** (SEC-04) — nicht anwendbar, PROJ-3 prüft keine Zugangsdaten
- [!] **Autorisierung zur Laufzeit mit zwei Konten, Injection per POST, Rate Limits, Sicherheits-Header** — NOT VERIFIED — prototype

**Akzeptierte Ausnahme (Design, Eric am 2026-12-18):** Der Prüfverlauf wird mit der Sitzung des Nutzers geschrieben. Wer die Datenbank-Schnittstelle direkt aufruft, kann für eigene Kunden Verlaufseinträge mit beliebigem Ergebnis anlegen und damit auch die Drosselung umgehen (AC-21). Fremde Konten sind nicht betroffen. Der Eintrag im Design nennt noch keine Control-ID (SEC-02/SEC-03) und keine Ausgleichsmaßnahme, die SEC-08 verlangt. Vor echtem Einsatz neu bewerten (`/init quality`).

## Regression (PROJ-1, PROJ-2)

Abzweigpunkt `d87af60`, 41 Dateien (+2593/−33) in 6 Commits, keine Datei gelöscht.
- [x] **Gemeinsame PLZ-Regel** — Gegenprobe: Firmendaten-Schema im alten und im neuen Stand mit 7 Fällen (DE 1234 / 12345 / 1234A, AT 1 / 1010 / 10/10, GB „SW1A 1AA“) → identische Ergebnisse und Meldungen (`diff` ohne Unterschied)
- [x] **PROJ-2 AC-6** Abgemeldet → Anmeldeseite ohne Navigation — `curl`: `/rechnungen`, `/kunden`, `/firmendaten`, `/gibtsnicht` → 307 auf `/anmelden`; `/anmelden` und `/registrieren` ohne `<nav`, ohne Navigationslinks
- [x] **PROJ-1 AC-8 und Formulare** — geschützte Pfade → 307; beide Formulare `method="post"`, `cf-turnstile` im Markup
- [x] **Tests nicht abgeschwächt** — `git diff d87af60..HEAD -- '*.test.*' vitest.config.* package.json eslint.config.* tsconfig.json`: keine bestehende Testdatei und keine Konfiguration geändert; `grep -rnE '\b(it|test|describe)\.(skip|only|todo)' src` → 0 Treffer
- [!] **PROJ-1 und PROJ-2 angemeldet** (AC-1 bis AC-6, AC-9 bis AC-14, EC-1 bis EC-7 von PROJ-1; AC-1 bis AC-5, AC-7 bis AC-17, EC-2 bis EC-7 von PROJ-2) — NOT VERIFIED, braucht Anmeldung oder Browser. Ihre implementierenden Dateien liegen nicht im Diff und ihre Tests sind grün. **PROJ-2 AC-3 nach `/refine`:** Die Kundenseite benutzt `LeererZustand` nicht mehr, `rechnungen/page.tsx` ist unverändert.

## E2E-Tests
- Status: **nicht gelaufen** (`/e2e-tests` für kritische Abläufe; es gibt noch keine Playwright-Suite unter `tests/`)

## Nicht geprüft in diesem Lauf

- [!] Alle angemeldeten Seiten und ihre Darstellung (AC-1 bis AC-13, AC-15 bis AC-22 live) — keine Zugangsdaten, kein Schreiben in die einzige Cloud-Datenbank
- [!] AC-14 — erst mit PROJ-4 prüfbar (Spec)
- [!] AC-23 und AC-26 zur Laufzeit (Änderungs-/Löschversuch am Verlauf und Abfrage als zweites Konto direkt bei Supabase) — keine Zugangsdaten; die Policies wurden nur als Datei gelesen
- [!] Ob `20261218090000_kunden.sql` in der Cloud-Datenbank genau so liegt — kein Datenbankzugang für die Prüfer. Beim Einspielen am Build-Tag wurden beide Tabellen per MCP geprüft und der Sicherheitshinweis zeigte nur die bekannte Warnung „Leaked Password Protection disabled“.
- [!] AC-21 elfte Prüfung in echter Sitzung, EC-6 mit echter abgelaufener Sitzung
- [!] EC-7 und alle Breiten (375 / 768 / 1440 px) — kein Browser
- [!] AC-4 Klick irgendwo in der Zeile (`position: relative` auf `<tr>`), AC-17 Knopfzustand, BUG-1 im Browser
- [!] Browserkonsole und DevTools (Pflicht aus der globalen CLAUDE.md) — nicht verfügbar
- [!] Server-Aktionen ohne Sitzung zur Laufzeit — auf dem Dev-Server ist das Aktionen-Manifest für die Kundenseiten noch nicht kompiliert, ein POST mit erfundener ID ergibt nur 400. Durch Code und `kunden.actions.test.ts:88` belegt.
- [!] Seitenübergreifend: Cross-Browser (Chrome, Firefox, Safari) — kein Browser

## Unit-Tests (Step 6)

- Neu: `kunden.data.test.ts` → „nennt die Namen anderer Kunden mit derselben USt-IdNr. und schließt den eigenen aus (AC-12)“. Vorher hatte weder der Hinweis noch `andereKundenMitNummer` einen Test.
- **Rotbeweis** (nur diese Datei): Die Ausschlusszeile des eigenen Kunden entfernt und die Trefferliste gekürzt → der Test schlägt fehl (`expected [ 'Filiale Nord' ] to deeply equal [ 'Filiale Nord', 'Filiale Süd' ]`), danach Original wiederhergestellt → 10 von 10 Tests grün, `git diff` auf `kunden.data.ts` leer. Die Prüfung der Aufrufschritte (`eq`, `neq`) wurde dabei nicht einzeln rot gemacht, weil die erste Zeile schon abbrach.

## Gefundene Fehler

#### BUG-1: Meldung „Dieser Kunde existiert nicht mehr“ verschwindet
- **Schweregrad:** Low
- **Status:** Deferred (Vorschlag)
- **Class:** Eine Client-Komponente setzt eine Meldung und lädt danach eine Seite neu, die sich selbst durch `notFound()` ersetzt
- **Control / AC:** EC-3
- **Sweep:** `grep -rn "router.refresh()" src --include=*.tsx | grep -v .test.` — 1 Treffer (`ustidnr-karte.tsx:41`)
- **Schritte:**
  1. Kunde A in Tab 1 öffnen, „Erneut prüfen“ wählen.
  2. Vorher oder währenddessen Kunde A in Tab 2 löschen.
  3. Erwartet: „Dieser Kunde existiert nicht mehr“.
  4. Tatsächlich (aus dem Code abgeleitet, im Browser nicht gesehen): `ustidnr-karte.tsx:39` setzt die Meldung, `:41` ruft danach ohne Bedingung `router.refresh()` auf, `[id]/page.tsx:23` liefert `notFound()`, die Karte samt Meldung verschwindet und „Seite nicht gefunden“ erscheint. Gespeichert wird nichts, die Garantie hält. Der Test `ustidnr-karte.test.tsx:103` mockt den Router und sieht das nicht.

#### BUG-2: Stockende VIES-Antwort bekommt den falschen Grund
- **Schweregrad:** Low
- **Status:** Deferred (Vorschlag)
- **Class:** Ein Abbruch durch das Zeitlimit beim Lesen des Antwortinhalts wird als „unerwartete Antwort“ eingeordnet
- **Control / AC:** AC-17
- **Sweep:** `grep -rn "\.json()" src --include=*.ts | grep -v .test.` — 1 Treffer (`vies.integration.ts:66`)
- **Schritte:** Antwortkopf kommt, der Inhalt stockt. Erwartet: „VIES hat nicht geantwortet, bitte später erneut prüfen“ (Zeitüberschreitung). Tatsächlich nach 10007 ms „VIES hat unerwartet geantwortet“ (`antwort_unerwartet`), weil das `catch` um `antwort.json()` (`vies.integration.ts:65-68`) den Fehlernamen `TimeoutError`/`AbortError` nicht auswertet. Wie `abruf` es beim ersten Aufruf tut (`:56-62`). Probe: `INHALT_STOCKT {"ergebnis":"nicht_pruefbar","grund":"antwort_unerwartet"} 10007ms`. Die Prüfung endet trotzdem als „Nicht prüfbar“, nur der Grundtext ist falsch.

#### BUG-3: Erneutes Absenden nach einem Teilerfolg legt den Kunden doppelt an
- **Schweregrad:** Medium
- **Status:** Open (Vorschlag)
- **Class:** Mehrstufige Anlege-Aktion ohne Idempotenz: Ein Teilerfolg wird als Fehler gemeldet, Wiederholen legt doppelt an
- **Control / AC:** AC-18 (Kunde bleibt erhalten), AC-6
- **Sweep:** `grep -rn "\.insert(" src --include=*.ts | grep -v .test.` — 2 Treffer (`kunden.data.ts:89`, `:131`); betroffen ist die Folge in `kunden.actions.ts:90-92`
- **Schritte:**
  1. Unternehmen mit USt-IdNr. anlegen.
  2. Supabase fällt zwischen dem Anlegen des Kunden (`kunden.actions.ts:90`) und dem Schreiben der Prüfung (`kunden.data.ts:129-139`) aus.
  3. Erwartet: Der Nutzer erfährt, dass der Kunde schon gespeichert ist.
  4. Tatsächlich (aus dem Code abgeleitet, nicht provoziert, weil es nur eine Cloud-Datenbank gibt): Die Aktion meldet `dienst_nicht_erreichbar`, das Formular zeigt „Der Dienst ist gerade nicht erreichbar“ mit „Erneut versuchen“ (`kunden-formular.tsx:62-68,187-195`). Der Kunde existiert aber schon, ein zweites Absenden legt ihn ein zweites Mal an. Kein Test deckt einen Fehler nach dem erfolgreichen Anlegen ab. Workaround: den doppelten Kunden löschen.

#### BUG-4: Knopftext beim Speichern weicht von der Spec ab
- **Schweregrad:** Low
- **Status:** Deferred (Vorschlag)
- **Class:** Abweichung des Builds von der Spec, nur im Design notiert
- **Control / AC:** AC-17
- **Sweep:** `grep -rn "prüfe …\|Prüfe …" src --include=*.tsx | grep -v .test.` — 2 Treffer
- **Schritte:** AC-17 verlangt „Prüfe …“. Bei der automatischen Prüfung nach dem Speichern zeigt der Formularknopf „Speichere und prüfe …“ (`kunden-formular.tsx:199`). Das steht unter „Umsetzungshinweise“ im Design, die Spec wurde nicht angepasst. Entscheidung offen: Spec per `/refine` anpassen oder den Text ändern.

#### Außerdem bemerkt (keine Fehler, nicht verifiziert)
- Kundenart fehlt in einer von Hand gebauten Anfrage → englische Zod-Meldung („Invalid option …“); über die Oberfläche nicht erreichbar (`kunden.schema.ts:11`).
- Ein NUL-Zeichen in einem Textfeld löst vermutlich einen 400-Fehler der Datenbank aus und zeigt irreführend „Dienst nicht erreichbar“ (`kunden.data.ts:32`). Nicht zur Laufzeit geprüft.
- `kunde_fehlt` nach dem Anlegen wird im Formular nicht behandelt (`kunden-formular.tsx:54-57`); praktisch nicht erreichbar.
- Der Browser-Tab der Detailseite zeigt immer „Kunde · Calculum“, nicht den Namen (`[id]/page.tsx:17`).
- Die Liste lädt alle Prüfungen aller Kunden mit (`kunden.data.ts:43`); wächst ohne Grenze, im Design als Annahme vermerkt.
- Die Kunden-Abfragen filtern nicht zusätzlich nach `konto_id`, nur Row Level Security schützt (`firmendaten.data.ts:24,36` filtert doppelt). Nach SEC-03 zulässig, aber uneinheitlich.
- `features/INDEX.md`, Abschnitt „Deployments“, enthält noch die Vorlagenzeile `v1.0.0 · 2026-01-31 · https://app.example.com · PROJ-1, PROJ-2`, obwohl beide Features nur „Approved“ sind. `/security-check` und `/audit` lesen diese Zeile.

## Zusammenfassung
- **Akzeptanzkriterien:** 25/26 durch Code, Test oder Schema belegt (AC-25 auch zur Laufzeit), 1 nicht prüfbar (AC-14, erst mit PROJ-4). **Keine angemeldete Seite wurde angesehen.**
- **Randfälle:** 8/10 belegt, EC-3 mit Fehler (BUG-1), EC-7 nicht prüfbar (Browser).
- **Gefundene Fehler:** 4 (0 kritisch, 0 hoch, 1 mittel, 3 niedrig). Vorschlag: Open 1 (BUG-3), Deferred 3 (BUG-1, BUG-2, BUG-4).
- **Sicherheit:** 9 Prüfungen belegt, 3 NOT VERIFIED (Brute Force nicht anwendbar; Laufzeit-Autorisierung und Injection `prototype`).
- **Regression:** keine Regression gefunden; angemeldete Seiten von PROJ-1 und PROJ-2 nicht prüfbar.
- **Produktionsreif:** **NEIN, noch nicht: „nicht verifiziert“.** Es gibt keinen kritischen oder hohen Fehler, aber keine einzige angemeldete Seite und kein Kundenfluss im laufenden Betrieb wurde beobachtet. Laut QA-Regel bleibt das Feature **In Review**, bis du die Schritte der Liste unten selbst durchgespielt und zurückgemeldet hast.
- **Empfehlung:** Erst den Nutzertest (folgt im Chat) durchführen. Danach `/build PROJ-3`, um BUG-3 zu beheben, dann `/qa` mit enger Nachprüfung.
