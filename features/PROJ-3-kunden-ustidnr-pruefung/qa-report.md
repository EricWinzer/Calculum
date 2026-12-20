# QA-Bericht PROJ-3: Kunden & USt-IdNr.-Prüfung

**Geprüft:** 2026-12-18 (erste Prüfung und Nachprüfungen), zuletzt 2026-12-19 (Nachprüfung nach BUG-17 und BUG-18)
**App-URL:** `http://localhost:3000` (Dev-Server, `probe.kind: http`). Es standen **weder Anmeldedaten noch ein Browser** zur Verfügung, und in die einzige Cloud-Datenbank (ADR-001) durfte nichts geschrieben werden. Deshalb konnte **keine angemeldete Seite beobachtet werden**. Beobachtet wurde nur der abgemeldete Zustand per `curl`. Alles andere ist durch Code, Schema und Tests belegt, nicht durch Ansehen.
**Prüfer:** QA Engineer (KI), drei unabhängige Prüfläufe (Akzeptanz, Sicherheit, Regression), zusammengeführt von der Hauptsitzung; Nachprüfung: ein unabhängiger Prüflauf mit allen drei Bereichen
**Umfang:** Erste Prüfung `full`. Suite einmal vorab: `npm test` → 33 Dateien, 214 Tests grün. Danach kam ein QA-Test hinzu; nur diese Datei lief erneut (`kunden.data.test.ts`, 10 von 10 grün), die ganze Suite nicht. **Nachprüfung am 2026-12-18** nach dem Fix von BUG-3 (Commit `d80bab3`): siehe Abschnitt „Nachprüfung nach dem Fix von BUG-3“. Dort steht auch, was aus der ersten Prüfung unverändert gilt.
**Nutzertest:** Eric hat am 2026-12-18 begonnen, die Schritte selbst durchzuspielen (Geräte: Mac mit Safari und iPhone; der Browser auf dem iPhone ist nicht genannt, die Ergebnisse waren dort gleich, nur BUG-5 trat dort nicht auf). Bestätigt: Schritt 1 (Anlegen, „Gültig“), Schritt 2 (erfundene Nummer, „Erneut prüfen“), Schritt 3 (doppelte Nummer, Hinweis nach dem Speichern), Schritt 4 teilweise (Namensuche, Meldung bei zu langem Namen, gekürzte Anzeige), Schritt 5 (Löschen mit Rückfrage). Sein Fund aus der Liste steht als BUG-5, der aus dem Löschfenster als BUG-8. Schritt 7 (Konsole) ist auf beiden Geräten bestätigt: keine roten Fehler. Schritt 6 (PROJ-2 AC-3 und AC-7) und der Rest von Schritt 4 (leere Suche, Breiten) sind ebenfalls bestätigt.
**Qualitätsstufe:** `prototype` (nur Geheimnisse, Git-Verlauf und Zugangsdaten in der URL sind Pflicht; zusätzlich wurde Row Level Security gelesen, weil das PRD sie vorschreibt).

> Legende: `[x]` in diesem Lauf belegt (Beleg steht in der Zeile) · `[ ] BUG` als fehlerhaft belegt · `[!] NOT VERIFIED` nicht prüfbar, mit Grund
> **„Code/Test“** heißt: Die Logik ist im Code (Datei:Zeile) und durch einen gelesenen Test belegt, die Seite selbst wurde nicht angesehen.

## Akzeptanzkriterien

- [x] **AC-1** Liste mit Spalten, Status, Sortierung — `kunden-liste.tsx:47-75`, `kunden.rules.ts:27-33,68-70`, `kunden/page.tsx:23-30`; Tests `kunden-liste.test.tsx:21`, `ustidnr-status.test.tsx:5` (Code/Test)
- [x] **AC-2** Leerer Zustand mit Knopf — `kunden-liste.tsx:20-31`, `kunden-liste.test.tsx:53` (Code/Test)
- [x] **AC-3** Suche über Name und Ort, „Kein Kunde gefunden.“ — `kunden.rules.ts:73-79`, `kunden-liste.tsx:44-45`, `kunden-liste.test.tsx:39,46` (Code/Test); **vom Nutzer bestätigt** am 2026-12-18 (Nutzertest 4): Die Namensuche funktioniert
- [x] **AC-4** Liste führt zur Detailseite — **Nachprüfung 2026-12-18:** Der Sweep zu BUG-5 liefert 0 Treffer, jede Zelle trägt einen eigenen Link zum eigenen Kunden (`kunden-liste.tsx:72-89`, Test `kunden-liste.test.tsx:39-54`); **vom Nutzer bestätigt** am 2026-12-18, Mac/Safari: Die Auswahl der Kunden klappt. Offen bleiben zwei Funde zur Bedienbarkeit derselben Lösung (BUG-9, BUG-10). Die Detailseite selbst (Angaben, Status, Verlauf, Bearbeiten, Löschen) ist nur nach Code belegt: `[id]/page.tsx:35-87`; der Diff berührt sie nicht.
- [x] **AC-5** Hinweisleiste, Ladezustand, Fehlerzustand — `FirmendatenHinweis` in `kunden/page.tsx:18`, `neu/page.tsx:15`, `[id]/page.tsx:34`, `bearbeiten/page.tsx:19`; `loading.tsx`; `(geschuetzt)/error.tsx:7-12` (nur Code)
- [x] **AC-6** Anlegen mit Pflichtfeldern — `kunden.schema.ts:32-36`, `kunden-formular.test.tsx:44`, `kunden.schema.test.ts:20` (Code/Test); **vom Nutzer bestätigt** am 2026-12-18 (Nutzertest 1): ein Unternehmen und eine Privatperson angelegt
- [x] **AC-7** Privatperson ohne USt-IdNr.-Feld — `kunden-formular.tsx:135,178,103`, `kunden.schema.ts:50-51`, DB-Regel `20261218090000_kunden.sql:18`; `kunden-formular.test.tsx:81,88` (Code/Test)
- [x] **AC-8** Alle Feldfehler auf einmal, kein Speichern — `kunden.schema.ts:23-67`, `kunden.actions.ts:87-88`; Probe: leeres Formular → 7 Feldfehler; `kunden.actions.test.ts:64`; **vom Nutzer bestätigt** am 2026-12-18 (Nutzertest 4): Ein zu langer Name ergibt beim Anlegen die Meldung „Höchstens 100 Zeichen“
- [x] **AC-9** Erfolg zeigt „Kunde gespeichert.“ und öffnet den Kunden — `kunden-formular.tsx:55-57`, `kunden.actions.ts:93`; `kunden-formular.test.tsx:44` (Code/Test)
- [x] **AC-10** Ändern, Kundenart fest — `kunden-formular.tsx:110-114`, `kunden.actions.ts:105-107`, `kunden.data.ts:98`, Spaltenrecht Migration `:34-35`; `kunden.actions.test.ts:106`, `kunden.data.test.ts:58` (Code/Test)
- [x] **AC-11** USt-IdNr. wird vereinheitlicht — `ust-idnr.rules.ts:7-9`, `kunden.schema.ts:17`; Probe mit geschütztem Leerzeichen und Tab; `kunden.schema.test.ts:49`
- [x] **AC-12** Hinweis auf doppelte USt-IdNr. mit Namen, Speichern bleibt möglich — **vom Nutzer bestätigt** am 2026-12-18 (Nutzertest 3): Beim Anlegen eines Kunden mit doppelter USt-IdNr. erscheint der Hinweis direkt nach dem Speichern. Der Nutzer hatte ihn zuerst übersehen und deshalb gemeldet, er erscheine erst beim erneuten Öffnen. Der Hinweis steht auf der Kundenseite, die sich nach dem Speichern öffnet (Design-Entscheidung `design.md:250`); Beleg im Code: `[id]/page.tsx:28,49-56`, `kunden.data.ts:73-83`, Index nicht eindeutig `Migration:24`; **neuer QA-Test** `kunden.data.test.ts` („AC-12“), rot geprüft (Gegenprobe: Ausschluss des eigenen Kunden entfernt und Treffer gekürzt → Test schlägt fehl)
- [!] **AC-14** Löschen bei vorhandener Rechnung gesperrt — Code vorhanden (`kunden.data.ts:116` übersetzt 23503, `kunde-loeschen-dialog.tsx:51,85` sperrt), nur mit Mocks getestet. Laut Spec erst mit PROJ-4 prüfbar, weil es vorher keine Rechnungen gibt.
- [x] **AC-13** Löschen mit Rückfrage, Verlauf wird mit gelöscht — `kunde-loeschen-dialog.tsx:41-90`, Kaskade Migration `:93-94`; `kunde-loeschen-dialog.test.tsx:38,45,54` (Code/Test); **vom Nutzer bestätigt** am 2026-12-18 (Nutzertest 5): Die Rückfrage erscheint, der Kunde ist nach dem Löschen weg (der gelöschte Verlauf selbst wurde nicht angesehen). Darstellung bei langem Namen: BUG-8
- [x] **AC-15** Prüfung nach dem Speichern, Ergebnis mit Zeitpunkt — `kunden.actions.ts:90-92`, `ustidnr-karte.tsx:62-65`, `kunden.rules.ts:81-93` (Europe/Berlin); `kunden.actions.test.ts:51`, `ustidnr-karte.test.tsx:37`; Live-Antwort von VIES auf eine Dummy-Nummer → „Ungültig“ (Probe); **vom Nutzer bestätigt** am 2026-12-18 (Nutzertest 1): Bei einem Unternehmen mit USt-IdNr. erscheint „Gültig“ (den Zeitpunkt hat er nicht ausdrücklich genannt)
- [x] **AC-16** „Erneut prüfen“, neueste Prüfung gilt — **vom Nutzer bestätigt** am 2026-12-18 (Nutzertest 2: erfundene Nummer, „Erneut prüfen“ funktioniert); Code/Test: `kunden.actions.ts:121-133`, `ustidnr-karte.tsx:32-48`, `kunden.rules.ts:46-56`; `kunden.actions.test.ts:126`, `ustidnr-karte.test.tsx:69` (Code/Test)
- [x] **AC-17** Wartezeit höchstens 10 s, „Prüfe …“ — `vies.integration.ts:7,54`; gemessen: keine Antwort → `nicht_pruefbar/zeitueberschreitung` nach **10013 ms**; `ustidnr-karte.tsx:74-76`, `ustidnr-karte.test.tsx:79`. **Zwei Abweichungen, siehe BUG-2 und BUG-4.**
- [x] **AC-18** VIES-Ausfall verhindert das Speichern nie — `kunden.actions.ts:90-92`, `vies.integration.ts:56-62,66-68`; `kunden.actions.test.ts:71`, `vies.integration.test.ts:39,46`. Der frühere Vorbehalt (Ausfall von Supabase zwischen den zwei Schreibschritten, BUG-3) ist seit `d80bab3` behoben, siehe Nachprüfung.
- [x] **AC-19** „Nicht prüfbar“ mit passendem Grund — `vies.integration.ts:27-28,45`, Texte `kunden.rules.ts:39-40`; `vies.integration.test.ts:25,54`. **Hinweis zur Spec:** Die zweite Hälfte („VIES deckt das Präfix nicht ab“) ist über die Oberfläche nicht erreichbar, weil das Schema jedes Präfix außerhalb der EU vorher ablehnt (Probe: CHE…, XI…, GR… → Feldfehler, EC-10). Der Code-Zweig existiert. Das ist ein Widerspruch in der Spec, kein Programmfehler.
- [x] **AC-20** Status wird berechnet, neue Nummer ohne Prüfung → „Noch nicht geprüft“ — `kunden.rules.ts:46-61`, `kunden.actions.ts:111-114`; Probe aller drei Fälle; `kunden.rules.test.ts:21,24,35`
- [x] **AC-21** Drosselung 10 pro Minute und Konto — `ustidnr-drosselung.ts:9-22`, `ustidnr-drosselung.rules.ts:1-7`, `kunden.actions.ts:74`; Probe: 12 Versuche → 10 frei, dann gesperrt, nach dem Fenster wieder frei; `ustidnr-drosselung.test.ts:9,27`, `kunden.actions.test.ts:77`. Die elfte Prüfung in einer echten Sitzung wurde nicht beobachtet. Der Zähler liegt im Arbeitsspeicher und gilt je Server-Instanz (Entscheidung im Design).
- [x] **AC-22** Verlauf, neueste zuerst — `pruefverlauf.tsx:28-37`, `kunden.data.ts:67`; `ustidnr-karte.test.tsx:129`, `kunden.rules.test.ts:74,81`
- [x] **AC-23** Verlauf unveränderlich — Migration `:103-105` (nur `select` und `insert` auf einzelne Spalten, keine Update- oder Delete-Policy). Der Versuch mit dem Nutzerschlüssel direkt bei Supabase fehlt, siehe NOT VERIFIED.
- [x] **AC-24** Verlauf wird mit dem Kunden gelöscht — Migration `:93-94` (`on delete cascade`)
- [x] **AC-25** Abgemeldet kein Zugriff — **Laufzeit:** `curl -i` auf `/kunden`, `/kunden/neu`, `/kunden/<uuid>`, `/kunden/<uuid>/bearbeiten`, `/kunden/keine-uuid`, `/kunden?x=1` → jeweils `307 location: /anmelden`; auch mit Header `RSC: 1` und mit falschem Cookie; `/kunden/x.png` → 307 über den Layout-Schutz; `curl -L /kunden` landet auf „Anmelden · Calculum“ ohne Kundeninhalt. Code `proxy.ts:14`, `zugang.ts:15-21`.
- [x] **AC-26** Nur eigene Kunden sichtbar — Row-Level-Security-Policies Migration `:37-56,107-115` (`to authenticated`, `auth.uid() = konto_id`), App nutzt nur die Nutzersitzung (`server.ts:11-13`), fremde Kennung → `notFound()` (`[id]/page.tsx:22-23`). **Laufzeit mit zweitem Konto fehlt**, siehe NOT VERIFIED.

**Ergebnis Akzeptanz:** 24 von 26 Kriterien durch Code, Test oder Schema belegt (AC-25 zusätzlich zur Laufzeit; AC-3, AC-6, AC-8, AC-12, AC-13, AC-15 und AC-16 zusätzlich vom Nutzer bestätigt; AC-14 zählt nicht); **AC-4 fehlerhaft (BUG-5)**; **AC-14 NOT VERIFIED** (laut Spec erst mit PROJ-4 prüfbar). Die Prüfer haben keine angemeldete Seite angesehen; vom Nutzer sind Schritt 1, 2, 3, 5 und 7 und ein Teil von Schritt 4 durchgespielt (Mac/Safari und iPhone).

## Randfälle

- [x] **EC-1** VIES nicht erreichbar → Eintrag „nicht prüfbar“, Knopf wieder frei — `vies.integration.ts:56-73`, `kunden.actions.ts:76-78`, `ustidnr-karte.tsx:74`; `vies.integration.test.ts:39`, `kunden.actions.test.ts:71`
- [x] **EC-2** Doppelter Abruf in derselben Sekunde (Garantie) — `unique (kunde_id, abruf_sekunde)` Migration `:88-89,95`, `abgerufen_am` für Nutzer nicht schreibbar `:105`, `kunden.data.ts:137`, `kunden.actions.ts:80-81`; `kunden.data.test.ts:81`. Kleine Abweichung vom Design: Bei „doppelt“ gibt die Aktion ihr eigenes VIES-Ergebnis zurück, nicht den vorhandenen Eintrag. Ohne sichtbare Folge. Den Fall testet keine Aktion.
- [ ] **EC-3** Kunde in anderem Tab gelöscht, während die Prüfung läuft: **Garantie hält** (Fremdschlüssel Migration `:93-94`, `kunden.data.ts:138`, es wird nichts gespeichert), aber **BUG-1**: Die Meldung „Dieser Kunde existiert nicht mehr“ verschwindet.
- [x] **EC-4** Nummer geändert, während die Prüfung läuft — `kunden.rules.ts:51-53` (nur Prüfungen zur heutigen Nummer zählen, Status wird nicht gespeichert); `kunden.rules.test.ts:35`
- [x] **EC-5** Gleichzeitiges Speichern, der letzte Stand gilt — `kunden.data.ts:95-107` (keine Versionsprüfung, so in der Spec entschieden). Kein eigener Test.
- [x] **EC-6** Sitzung abgelaufen → Anmeldeseite — erste Anweisung jeder Aktion `angemeldetenNutzerHolen()` (`kunden.actions.ts:86,100,123,138`, `zugang.ts:20`), Clients reichen die Weiterleitung weiter; `kunden.actions.test.ts:88`. Mit echter abgelaufener Sitzung nicht geprüft.
- [x] **EC-7** Sehr langer Name wird gekürzt — **vom Nutzer bestätigt** am 2026-12-18 (Nutzertest 4, Mac/Safari und iPhone): Der Name wird gekürzt angezeigt. Code `kunden-liste.tsx:59,65` (`max-w-64 truncate`). Die Breiten 375, 768 und 1440 px hat der Nutzer nicht einzeln angegeben; sein Test 4 gilt insgesamt als bestanden.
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

## Nachprüfung nach dem Fix von BUG-3 (2026-12-18)

**Art:** Nachprüfung (Re-verification), nicht die erste Prüfung. Anlass: BUG-3 war `Open`, und seit diesem Bericht kam ein Commit dazu.
**Umfang:** `git diff --stat 0275189e593b93fdcd27573ba31628eb317d1a87..HEAD` → 5 Dateien, +82/−6 (Commit `d80bab3`). Produktionsdateien: `kunden.actions.ts`, `kunden-formular.tsx`. Kein gemeinsamer Code (weder Rahmen noch Anmeldung noch Migration), deshalb ein einziger Prüflauf mit den Bereichen Funktion, Sicherheit und Regression, beschränkt auf den Diff und die Angriffspunkte von BUG-3. Der Prüfer kannte den Build nicht.
**Unverändert seit `0275189`, nicht erneut geprüft:** alle übrigen AC und EC dieses Berichts, deren Dateien nicht im Diff liegen. Ihre Haken stammen aus dem ersten Lauf und sind hier nicht neu gesetzt.
**Suite einmal vorab:** `npm test` → 33 Dateien, 221 Tests grün, Exit 0, Stand `d80bab3`. Dazu `npm run typecheck` → Exit 0 und `npm run build` → Exit 0 („Compiled successfully“). Die Migration lief nicht erneut: Der Diff berührt `supabase/` nicht.

### BUG-3 geschlossen
- [x] **BUG-3 geschlossen.** Auf das Anlegen folgt jetzt `pruefungNachSpeichern` (`kunden.actions.ts:91-98`, aufgerufen in `:108` und `:129`). Scheitert die Prüfung, endet die Aktion mit `ok: true` und `nicht_abgeschlossen`, nicht mit `dienst_nicht_erreichbar`. Beleg: `kunden.actions.test.ts` 23 von 23 grün; Sweep `grep -rn "\.insert(" src --include=*.ts | grep -v .test.` → weiterhin 2 Treffer (`kunden.data.ts:89`, `:131`), beide im geprüften Ablauf.
- [x] **Gleiche Fehlerart an anderer Stelle:** Ändern ist durch denselben Fix abgedeckt (`:129`). Löschen (`:152-165`), „Erneut prüfen“ (`:137-150`) und Firmendaten (`firmendaten.actions.ts:17-41`) haben nur einen Schreibschritt. Zwei Restfälle: BUG-6.
- [x] **Alle Verbraucher des neuen Ergebnistyps behandelt:** `grep -rn "\.pruefung\|art ===\|PruefNachSpeichern\|SpeicherErgebnis" src` → nur `kunden-formular.tsx:57-58`, dort mit Zweig für `nicht_abgeschlossen`. `ustidnr-karte.tsx` nutzt `PruefAusgang` ohne die neue Variante.

### AC/EC im Umfang des Diffs
- [x] **AC-6, AC-9, AC-10, EC-9** unverändert in ihrem Verhalten — `kunden-formular.test.tsx` 13 von 13, `kunden.actions.test.ts:53,66-72,114-122`
- [x] **AC-15, AC-16, AC-20** — Im Normalfall reicht der Wrapper das Ergebnis unverändert durch (`kunden.actions.ts:93`); „Erneut prüfen“ meldet einen Ausfall weiter als Fehler (`:145`, Test `:129-132`, Gegenprobe M5 rot); bei `nicht_abgeschlossen` entsteht kein Verlaufseintrag, der Status lautet „Noch nicht geprüft“ (`design.md:277`)
- [x] **AC-18, EC-1** — VIES-Ausfall bleibt ein Ergebnis („nicht prüfbar“, `vies.integration.ts:41-77`); Supabase-Ausfall nach dem Speichern lässt den Kunden stehen und liefert `ok: true` (`kunden.actions.ts:94-97`, Tests `:104-113`)
- [x] **AC-21** — Die Drosselung kommt vor dem `try` (`kunden.actions.ts:78`), liefert `gedrosselt` und wird nicht zu `nicht_abgeschlossen` umgedeutet; `kunden.actions.test.ts:79-85`
- [x] **EC-3** — `kunde_fehlt` wird zurückgegeben und vom Wrapper unverändert durchgereicht (`kunden.data.ts:138`, `kunden.actions.ts:83`, Test `:86-89`)
- [x] **EC-6** — Die Weiterleitung geht weiter nach oben (`unstable_rethrow`, `kunden.actions.ts:95`; Test `kunden.actions.test.ts:123-128` mit echtem `redirect()`); Sonderfall nach dem Anlegen: BUG-6
- [x] **Nach einem Teilerfolg wird die Liste neu geladen** — `revalidatePath` in `:109` und `:131-132`, Tests `:108,:121`
- [x] **Formular** zeigt „Kunde gespeichert.“, die Warnung „Die USt-IdNr. ließ sich nicht prüfen …“ und führt auf die Kundenseite, ohne „Dienst nicht erreichbar“ — `kunden-formular.test.tsx` (neuer Test, Code/Test; im Browser nicht gesehen)

### Gegenprobe der Tests (nur einzelne Dateien)
Fünf Brüche, je einzeln eingebaut und danach mit `git checkout` zurückgestellt: `try/catch` entfernt → 3 Tests rot; `unstable_rethrow` entfernt → 1 rot (EC-6); Warnung im Formular entfernt → 1 rot; „Erneut prüfen“ über den Wrapper geleitet → 1 rot (AC-16); `revalidatePath` bei Teilerfolg weggelassen → 1 rot. Wiederherstellung belegt: `shasum` identisch mit dem Stand vorher, `git status --short` zeigt nur `?? .claude/off.settings.local.json`, `git diff --stat` leer. Tests nicht abgeschwächt: `git diff --numstat 0275189..HEAD -- '*.test.*' vitest.config.* package.json eslint.config.* tsconfig.json` → 14/0 und 37/1; die eine gelöschte Zeile ist der Mock von `next/cache`, der jetzt auf `neuLaden` zeigt. Der alte Stand hatte keine Aussage über `revalidatePath`.

### Sicherheit und Regression (`prototype`)
- [x] **Geheimnisse** in den neuen Commits: `git log -p 0275189..HEAD` mit Mustern für Schlüssel, Tokens und Passwörter → 0 Treffer
- [x] **Keine Kundendaten in Protokollen oder Antworten:** Der Diff fügt keine `console.`-Ausgabe hinzu; die Antwort bei Teilerfolg ist `{ ok, kundeId, pruefung: { art } }` (`kunden.actions.ts:96,110`); die vorhandene Ausgabe `kunden.data.ts:30` schreibt nur Aktion, Code und Status
- [x] **Keine Zugangs- oder Personendaten in der URL:** `kunden-formular.tsx:109` `method="post"`, Ziel nur die UUID (`:59`)
- [x] **Abgemeldet** leitet weiter: `curl` auf `/kunden`, `/kunden/neu`, `/kunden/<uuid>`, `/kunden/<uuid>/bearbeiten` → jeweils `307 …/anmelden`
- [x] **Regression:** Andere Verbraucher von `kunden.actions` (`kunde-loeschen-dialog.tsx:20`, `ustidnr-karte.tsx:9`) nutzen unveränderte Exporte; Suite 221 grün; kein Deployed-Feature im INDEX
- [!] Alles darüber hinaus (Zugriff auf fremde Kunden, Einschleusen, Drosselung, Brute Force) — NOT VERIFIED — prototype; der Diff berührt keine Anmeldung

### Nicht geprüft in der Nachprüfung
- [!] Teilerfolg gegen die echte Datenbank (Ausfall zwischen den zwei Schreibschritten) — es gibt nur eine Cloud-Datenbank (ADR-001); nur mit Mocks belegt
- [!] Toast-Meldungen, Weiterleitung und neuer Kunde in der Liste im Browser — nur Code und Tests; **vom Nutzer bestätigt** am 2026-12-18 (Nutzertest 1 bis 7, Mac/Safari und iPhone)
- [!] Server-Aktion ohne Sitzung direkt per HTTP — die Kennung der Aktion ist ohne Browser nicht zu bekommen; EC-6 durch Code und Test belegt
- [!] BUG-6 und BUG-7 nur aus dem Code abgeleitet, nicht provoziert

## Nachprüfung nach den Fixes von BUG-5 und BUG-8 (2026-12-18)

**Art:** Nachprüfung (Re-verification). Anlass: BUG-5 war `Open`, BUG-8 `Deferred` und vom Diff berührt.
**Umfang:** `git diff --stat ce4b650..HEAD -- src` (letzter Berichts-Commit `ce4b650`) → 6 Dateien, +77/−16, drei Commits (`e81a0f0`, `45e1320`, `a14ef95`). Produktionsdateien: `src/features/kunden/kunden-liste.tsx`, `src/features/kunden/kunde-loeschen-dialog.tsx`, `src/components/rahmen/seitenkopf.tsx`; dazu drei Testdateien. `seitenkopf.tsx` ist ein **geteiltes Bauteil des App-Rahmens** (PROJ-2, sechs Seiten), deshalb lief die Prüfung mit allen drei Bereichen getrennt (Akzeptanz, Sicherheit, Regression), je ein unabhängiger Prüflauf ohne Kenntnis des Builds, zusammengeführt von der Hauptsitzung. Kein Schema, keine Anmeldung, keine Datenschicht im Diff.
**Unverändert seit `ce4b650`, nicht erneut geprüft:** alle AC und EC, deren Dateien nicht im Diff liegen (AC-5 bis AC-12, AC-15 bis AC-26, EC-1 bis EC-6, EC-8 bis EC-10). Ihre Haken stammen aus den früheren Läufen. Die Migrationsprüfung entfällt (`supabase/` nicht im Diff).
**Suite einmal vorab (Hauptsitzung):** `npm test` → 34 Dateien, 224 Tests grün, Exit 0, Stand `a14ef95`. Dazu im Regressionslauf: `npm run typecheck` Exit 0, `npm run lint` Exit 0, `npm run check:structure` 0 Fehler, `npm run build` Exit 0 (alle 10 Routen).

### Geschlossen
- [x] **BUG-5** — Sweep `grep -rn "after:absolute after:inset-0" src --include=*.tsx | grep -v "\.test\.\|components/ui"` → **0 Treffer** (zusätzlich `TableRow … relative` → 0); jede Zelle trägt ihren Link ohne Positionierung (`kunden-liste.tsx:72-89`); Test `kunden-liste.test.tsx:39-54` (rot auf altem Code in `/build`, hier einzeln grün: 3 Dateien, 15 Tests); **vom Nutzer bestätigt** am 2026-12-18, Mac/Safari: Die Auswahl der Kunden klappt.
- [x] **BUG-8** — Sweep erneut: nach den im Bug genannten Ausnahmen bleiben 0 Treffer ohne Umbruchregel (Lösch-Fenster `kunde-loeschen-dialog.tsx:73-81`, Seitenkopf `seitenkopf.tsx:15`; beide Regeln stehen im ausgelieferten CSS). Der Test prüft nur Klassen, kein Layout. **Vom Nutzer geprüft** am 2026-12-18: iPhone ausdrücklich „funktioniert“; Mac im privaten Fenster geprüft (ein Befund wurde nicht gemeldet; der Nutzer hat danach `/qa` angefordert). Ein älterer Stylesheet-Stand im normalen Safari-Fenster hatte die Wirkung zeitweise verdeckt.

### Weitere Änderung im Diff (auf Wunsch des Nutzers)
- Das Lösch-Fenster zeigt jetzt drei Zeilen: „Kunde“ / Name / „und der Prüfverlauf dieses Kunden werden endgültig gelöscht.“ (`kunde-loeschen-dialog.tsx:77-81`). AC-13 legt keinen Wortlaut fest (`spec.md:50`), also kein Widerspruch zur Spec. Test `kunde-loeschen-dialog.test.tsx:51-52` prüft die drei Zeilen; die frühere Prüfung wurde dafür ersetzt, nicht abgeschwächt (im Diff geprüft). Siehe BUG-12 zur Dokumentation.

### Neue Funde im Diff
- [ ] **BUG-9** (Medium) und **BUG-10** (Medium), beide an der Lösung von BUG-5. BUG-9 haben der Abnahme- und der Regressionslauf unabhängig voneinander gefunden. Außerdem **BUG-11** (Low) und **BUG-12** (Low). Einträge unter „Gefundene Fehler“.

### Sicherheit (`prototype`) — 11 geprüft, 7 NOT VERIFIED (davon 1 entfällt)
- [x] Geheimnisse in Diff und Verlauf `ce4b650..HEAD` (SEC-01): `git log -p ce4b650..HEAD | grep -cEi '<Muster>'` → 0; gesamter Verlauf (`git log -p --all`) → 0; Quellcode (`git ls-files | grep -v .env | xargs grep`) → 4 Treffer, alle Text oder Platzhalter, kein Wert; `.env.local` und `.next` ignoriert
- [x] Build und Client-Bundle: Muster über `.next/static`, `.next/dev/static` und die 25 ausgelieferten Skripte von `/anmelden` → 0 Treffer; nur `NEXT_PUBLIC_TURNSTILE_SITE_KEY` erwartungsgemäß im Client
- [x] Keine Zugangs- oder Personendaten in URLs im Diff (SEC-05): neue Links enthalten nur die Kunden-ID (`kunden-liste.tsx:19,73`), kein Query-String, kein Formular
- [x] Der Link je Zelle gibt keine Daten preis, die nicht schon in der Zeile standen (gleiche gelesene Felder wie vor dem Diff); kein Nutzertext als HTML (`grep dangerouslySetInnerHTML|innerHTML` → nur eine feste Konstante in `darstellung-skript.tsx:11`, nicht im Diff)
- [x] Autorisierung, Server-Aktionen, Datenschicht, Konfiguration unverändert (`git diff --name-only ce4b650..HEAD | grep -E 'actions|\.data\.|proxy|supabase/'` → 0 Dateien); Tests nicht abgeschwächt, kein `skip`/`only`/`todo`
- [x] AC-25 erneut: `curl` auf `/kunden`, `/kunden/neu`, `/kunden/<uuid>`, `/kunden/<uuid>/bearbeiten`, `/kunden?q=test` → jeweils 307 auf `/anmelden`
- [!] Brute Force: entfällt (PROJ-3 prüft keine Zugangsdaten); Einschleusung per POST, Rate-Limit, Antworten zur Laufzeit, AC-26 mit zwei Konten, Sicherheits-Header: NOT VERIFIED — prototype bzw. keine Zugangsdaten

### Regression (PROJ-1, PROJ-2; nichts „Deployed“)
- [x] `/anmelden` und `/registrieren` → 200 mit Formular (`method="post"`), geschützte Routen `/`, `/kunden`, `/kunden/neu`, `/firmendaten`, `/rechnungen` → 307 auf `/anmelden`
- [x] Nachbartests einzeln: `src/features/rahmen`, `proxy.test.ts`, `(geschuetzt)/error.test.tsx`, `src/lib/darstellung` → 8 Dateien, 35 Tests grün
- [x] `Seitenkopf` rendert Titel, Beschreibung und Aktion unverändert (Gegenprobe außerhalb des Repos, `renderToStaticMarkup`); der Diff ändert nur die Klassen des Textbehälters. Die sechs Seiten mit `Seitenkopf` (`kunden`, `kunden/neu`, `kunden/[id]`, `kunden/[id]/bearbeiten`, `firmendaten`, `rechnungen`) haben keine eigenen Seitentests: NOT VERIFIED

### Nicht geprüft in dieser Nachprüfung
- [!] Fokusrahmen am Namenslink (BUG-10), Vorlesen der Zeilen und der Beschreibung (BUG-9), Klickbereich bei unterschiedlich hohen Zellen: nur aus Code und CSS abgeleitet, kein Browser, kein Screenreader
- [!] Abschneiden mit „…“ in Name und Ort (EC-7) nach dem Umbau der Zellen: der Nutzer hat die Liste am 2026-12-18 bestätigt (AC-4), die Kürzung der Namen nach dem Fix aber nicht ausdrücklich genannt
- [!] Breiten 375 / 768 / 1440 px einzeln, Konsole nach dem Fix, Detailseite angemeldet
- [!] Keine neuen Unit-Tests in diesem Lauf: Die Tests des Builds sind rot-geprüft (BUG-5 und BUG-8 je einzeln auf altem Code rot). Die Lücke, die BUG-9 offen ließ (`getByText` sieht `aria-hidden` nicht), gehört in den Fix von BUG-9

## Nachprüfung nach den Fixes von BUG-9 und BUG-10 (2026-12-18)

**Art:** Nachprüfung (Re-verification). Anlass: BUG-9 und BUG-10 waren `Open`.
**Umfang:** `git diff --stat 38d6ea5..HEAD` (letzter Berichts-Commit `38d6ea5`) → 2 Dateien, +28/−5 (Commit `8c58a56`). Produktionsdatei: `src/features/kunden/kunden-liste.tsx`; Test: `src/features/kunden/kunden-liste.test.tsx`. Kein gemeinsamer Code, keine Datenschicht, kein Schema. Ein unabhängiger Prüflauf mit allen drei Bereichen (Abnahme, Sicherheit, Regression), zusammengeführt von der Hauptsitzung.
**Unverändert seit `38d6ea5`, nicht erneut geprüft:** alle übrigen AC und EC. Die Migrationsprüfung entfällt (`supabase/` nicht im Diff).
**Suite einmal vorab (Hauptsitzung):** `npm test` → 34 Dateien, 226 Tests grün, Exit 0, Stand `8c58a56`. Im Prüflauf zusätzlich: `npm run typecheck`, `npm run lint`, `npm run check:structure` (0 Fehler) und `npm run build` je Exit 0.

### Geschlossen
- [x] **BUG-9** — Sweep `grep -rn "aria-hidden" src --include='*.tsx' | grep -v "\.test\.\|components/ui" | grep -v "Icon aria-hidden\|Symbol aria-hidden"` → 2 Treffer, beide Ausnahmen (Typangabe `ustidnr-status.tsx:7`, Kommentar `kunden-liste.tsx:19`); Probe mit `isInaccessible()` und Zugriffsnamen: alle 12 Zellen zugänglich („Köln“, „Gültig“, „Privatperson“, …); Gegenprobe gegen die alte Fassung (`git show 38d6ea5:…`, Kopie im Scratchpad): `getByRole('cell', { name })` schlägt dort fehl, 9 verborgene Elemente mit Text; Test `kunden-liste.test.tsx:56-67` damit auf dem alten Code rot
- [x] **BUG-10** — Sweep `grep -rn "truncate p-0\|p-0 truncate" src --include='*.tsx' | grep -v components/ui` → 2 Treffer (`kunden-liste.tsx:75,80`), beide Links tragen `focus-visible:-outline-offset-2!` (`:16`, über `ZeilenLink` `:22`); ausgeliefertes und gebautes CSS enthalten `outline-offset: calc(2px * -1) !important`, das die globale Regel (`globals.css:155-159`, ohne Layer, ohne `!important`) übersteuert. **Vom Nutzer bestätigt** am 2026-12-18 (Tab-Durchgang und Klick auf Ort und Status nach Anleitung): keine Beanstandung; Gerät und Browser nannte er nicht ausdrücklich (zuvor Mac/Safari).
- [x] **AC-1, AC-3, AC-4, EC-7** im Umfang des Diffs: `npx vitest run src/features/kunden/kunden-liste.test.tsx` → 8 von 8 grün; Tab-Reihenfolge laut Probe: Suchfeld, dann ein Halt je Zeile (der Namenslink), die übrigen 9 Links `tabindex=-1`; Links, `title` und Ziele stimmen. EC-7 (Kürzung mit „…“): Code unverändert, der Nutzer hat die Liste bestätigt.

### Sicherheit (`prototype`) — 7 geprüft, 7 NOT VERIFIED (1 entfällt)
- [x] Geheimnisse in Diff und Verlauf `38d6ea5..HEAD`, im gesamten Verlauf (3 Treffer, nur Dokumentationstext), im Quellcode (3 Text-Treffer) und im Client-Bundle (`.next/static`, `.next/dev/static`): 0 Werte; `.env.local` und `.next` ignoriert
- [x] Keine Zugangs- oder Personendaten in URLs (SEC-05): Links nur mit Kunden-ID (`kunden-liste.tsx:22,76`)
- [x] Diff ändert weder Zugriff, Server-Aktionen, Datenschicht noch Konfiguration; keine Assertion abgeschwächt (eine Zeile `getAllByRole('link')).toHaveLength(3)` wurde ersetzt, weil sie den Fehler BUG-9 festschrieb; sie prüft nun `a:not([tabindex="-1"])` → 3)
- [x] Unangemeldet: `/kunden`, `/kunden/neu`, `/kunden/<uuid>`, `/kunden/<uuid>/bearbeiten`, `/` → 307 auf `/anmelden`; `/anmelden`, `/registrieren` → 200 mit `method="post"`
- [!] Brute Force: entfällt; Einschleusung per POST, zwei Konten, Rate-Limit, Antworten, Header: NOT VERIFIED — prototype

### Neuer Fund
- [ ] **BUG-13** (Low, Deferred): Der Zugriffsbaum zählt jetzt 12 statt 3 Links. Eintrag unter „Gefundene Fehler“. Nach der Regel für Nachprüfungen startet ein nicht blockierender Fund keine neue Runde.

### Nicht geprüft in dieser Nachprüfung
- [!] Aussehen des Fokusrahmens und echtes Vorlesen mit VoiceOver (BUG-9, BUG-13): kein Screenreader, kein Browser des Prüflaufs; für den Fokusrahmen liegt die Aussage des Nutzers vor (siehe BUG-10)
- [!] Breiten 375 / 768 / 1440 px einzeln, Konsole, angemeldete Seiten, Klick in jede Zelle durch die Prüfer: keine Zugangsdaten, kein Browser
- [!] Der Test für BUG-10 prüft nur, dass die Klasse am Link steht, nicht dass sie im Browser gewinnt; das belegen die CSS-Prüfung und der Nutzertest

## Nachprüfung nach den Fixes von BUG-1, BUG-2, BUG-7 und BUG-11 (2026-12-18)

**Art:** Nachprüfung (Re-verification). Anlass: Batch `/build PROJ-3 deferred` (Commit `48a6d97`, „fix(PROJ-3): BUG-1, BUG-2, BUG-7, BUG-11“).
**Umfang:** `git diff --stat fe339b4..HEAD` → 7 Dateien, +52/−9. Produktionsdateien: `ustidnr-karte.tsx`, `vies.integration.ts`, `kunden.actions.ts`, `src/app/(geschuetzt)/kunden/[id]/page.tsx`. Kein gemeinsamer Code, keine Datenschicht, kein Schema. Zwei unabhängige Prüfläufe (Abnahme; Sicherheit mit Regression), zusammengeführt von der Hauptsitzung.
**Unverändert seit `fe339b4`, nicht erneut geprüft:** alle übrigen AC und EC. Migrationsprüfung entfällt (`supabase/` nicht im Diff).
**Suite einmal vorab (Hauptsitzung):** `npm test` → 34 Dateien, 229 Tests grün. Beim Build zusätzlich `npm run check` (Lint, Typen, Struktur, Tests, Build) Exit 0. Rot-Beweis der drei neuen Tests im Build: ohne Fix schlagen genau diese drei fehl.

### Geschlossen
- [x] **BUG-2** — Sweep `grep -rn "\.json()" src --include=*.ts | grep -v .test.` → 1 Treffer (`vies.integration.ts:66`), `catch` in `:67-71` wertet `TimeoutError`/`AbortError` aus; Probe mit echtem `fetch`: stockender Inhalt → `zeitueberschreitung` nach 10009 ms, kaputtes JSON → weiter `antwort_unerwartet`; Test `vies.integration.test.ts:55`
- [x] **BUG-7** — Sweep `grep -rn "catch" src --include=*.ts | grep -v "\.test\."` → 7 Treffer, nur `kunden.actions.ts:94` fing ohne Protokoll alles; protokolliert jetzt `code || name` ohne Kundendaten (`:97-100`), `unstable_rethrow` steht davor (Weiterleitung EC-6 bleibt); Test `kunden.actions.test.ts:115`
- [x] **BUG-11** — Sweep `grep -rn "break-words" src --include='*.tsx' | grep -v components/ui` → 0 Treffer; `[id]/page.tsx:63` `minmax(0,1fr)`, `:52,67,69` `[overflow-wrap:anywhere]`; beide Regeln im ausgelieferten CSS. Darstellung im Browser: NOT VERIFIED

### Nur zum Teil behoben
- [ ] **BUG-1** — Fall „Kunde vor dem Klick gelöscht“ behoben (`router.refresh()` nur noch bei `geprueft`, `ustidnr-karte.tsx:39-43`; `kunden.actions.ts:146` kehrt vor `revalidatePath` zurück). Fall „während der Prüfung gelöscht“ (`kunde_fehlt`, der eigentliche Fall von EC-3) bleibt: die Aktion ruft danach `revalidatePath` auf (`kunden.actions.ts:151-152`), der Server rendert die Seite neu, `notFound()` ersetzt die Karte samt Meldung. Aus Code und Next-Quelltext abgeleitet, im Browser NOT VERIFIED. Als **BUG-14** erfasst; EC-3 bleibt „mit Fehler“ (Garantie hält: nichts wird gespeichert, `on delete cascade`).

### Neue Funde (nicht blockierend, Deferred)
- [ ] **BUG-14**, **BUG-15** (beide Low): Einträge unter „Gefundene Fehler“. Nach der Regel für Nachprüfungen startet das keine neue Runde.

### Sicherheit (`prototype`) — 5 geprüft, NOT VERIFIED der Rest
- [x] Geheimnisse im Diff und Verlauf `fe339b4..HEAD`: 0 Treffer; im Client-Bundle (`.next/static`, `.next/dev/static`) und in `/anmelden`-HTML: 0 Treffer
- [x] Neues `console.error` (`kunden.actions.ts:97-100`) schreibt nur Code oder Klassenname, keine Nummer, keine Kunden- oder Konto-ID; Sweep auf `console.*` → 4 Treffer, alle ohne Nachricht und Eingabedaten
- [x] Keine Zugangsdaten in URLs: Diff bringt kein Formular; alle 3 `<form>` mit `method="post"`
- [x] Unangemeldet: `/kunden`, `/kunden/x`, `/kunden/<uuid>`, `/kunden/neu`, `/firmendaten`, `/` → 307 auf `/anmelden`
- [x] Diff ändert weder Zugriff, Datenschicht noch Konfiguration; keine Assertion abgeschwächt
- [!] Brute Force, Einschleusung, zwei Konten, Rate-Limit, Antworten: NOT VERIFIED — prototype

### Regression (PROJ-1, PROJ-2; nichts „Deployed“)
- [x] Suite 229 grün; `/anmelden`, `/registrieren` → 200; kein gemeinsamer Code im Diff
- [!] Angemeldete Wege von PROJ-1 und PROJ-2: NOT VERIFIED — keine Zugangsdaten

### Nicht geprüft in dieser Nachprüfung
- [!] Alle Laufzeitprüfungen hinter der Anmeldung (AC-15, AC-16, Knopfzustand AC-17, EC-3 im Browser): keine Zugangsdaten
- [!] Lange Namen auf der Kundenseite bei 375 / 768 / 1440 px (BUG-11): kein Browser
- [!] Der Test für BUG-1 mockt die Aktion und kann den `revalidatePath`-Fall nicht sehen (siehe BUG-14)

## Nachprüfung nach den Fixes von BUG-1, BUG-14 und BUG-15 und der Anpassung von AC-17 (2026-12-18)

**Art:** Nachprüfung (Re-verification). Anlass: `/refine PROJ-3` (Commit `390adb8`, AC-17 an den gebauten Knopftext angeglichen, BUG-4) und `/build PROJ-3 deferred` (Commit `3e27680`).
**Umfang:** `git diff --stat b01c688..HEAD` → 7 Dateien, +27/−6. Produktionsdateien: `src/features/kunden/kunden.actions.ts`, `src/features/kunden/kunden.data.ts`. Dazu `spec.md` (AC-17, Entscheidungsprotokoll), `design.md:28`. Kein gemeinsamer Code, keine Migration. Ein unabhängiger Prüflauf mit allen drei Bereichen (Abnahme, Sicherheit, Regression), zusammengeführt von der Hauptsitzung.
**Abweichung von der Regel:** Nach `/refine` gilt eigentlich die volle Breite. Die Anpassung ändert nur den Wortlaut von AC-17 hin zum schon gebauten und geprüften Verhalten; deshalb Nachprüfung im Umfang des Diffs, AC-17 ausdrücklich eingeschlossen.
**Unverändert seit `b01c688`, nicht erneut geprüft:** alle übrigen AC und EC. Migrationsprüfung entfällt (`supabase/` nicht im Diff); Produktions-Build nicht erneut (beim Build lief `npm run check` mit Exit 0).
**Suite einmal vorab (Hauptsitzung):** `npm test` → 34 Dateien, 231 Tests grün. Im Prüflauf einzeln: `kunden.actions.test.ts` und `kunden.data.test.ts` 36/36, `kunden-formular.test.tsx` und `ustidnr-karte.test.tsx` 26/26.
**Rot-Beweis der neuen Tests:** Stand `b01c688` per `git archive` in den Scratchpad, neue Testdateien eingesetzt → genau 3 Tests rot (BUG-14, BUG-15 in der Aktion, Marke in der Datenschicht), 33 grün. Keine Testzeile gelöscht, keine Konfiguration geändert, kein `.skip`/`.only`.

### Geschlossen
- [x] **BUG-1** — Sweep `grep -rn "router.refresh()" src --include=*.tsx | grep -v .test.` → 1 Treffer (`ustidnr-karte.tsx:43`), nur nach `geprueft` erreichbar; alle Meldungsfälle kehren vorher zurück (`:39-41`); „vor dem Klick gelöscht“: `kunden.actions.ts:147` vor jedem `revalidatePath`; „während der Prüfung gelöscht“: siehe BUG-14. Im Browser NOT VERIFIED.
- [x] **BUG-14** — Sweep `grep -rn "revalidatePath(" src --include=*.ts | grep -v "\.test\."` → 7 Treffer (`kunden.actions.ts:115,137,138,154,155,170`, `firmendaten.actions.ts:31`); die betroffene Stelle `:154-155` liegt hinter `if (pruefung.art === 'kunde_fehlt') return …` (`:153`); Test `kunden.actions.test.ts:187-191`, auf dem alten Code rot. Restinstanz im Speicherweg (`:137-138` mit dem Formular) als **BUG-16** erfasst.
- [x] **BUG-15** — Sweep `grep -rn "console.error" src --include=*.ts | grep -v "\.test\."` → 4 Treffer; das Paar `kunden.data.ts:30` / `kunden.actions.ts:100` ist über die Marke `protokolliert` entkoppelt (`kunden.data.ts:33`, `kunden.actions.ts:98-99`); die anderen beiden protokollieren nicht doppelt. Programmfehler ohne Marke werden weiter protokolliert (Test `kunden.actions.test.ts:115`, BUG-7 hält). Tests `kunden.actions.test.ts:127-133`, `kunden.data.test.ts:106-107`, beide auf dem alten Code rot.
- [x] **BUG-4** — Sweep `grep -rn "prüfe …\|Prüfe …" src --include=*.tsx | grep -v .test.` → 2 Treffer: `kunden-formular.tsx:201` („Speichere und prüfe …“ bzw. „Speichere …“, gesperrt `:200`), `ustidnr-karte.tsx:78` („Prüfe …“, gesperrt `:76`); stimmt mit `spec.md:56` (neuer Wortlaut AC-17), `spec.md:110` und `design.md:28,263-264` überein. Tests `kunden-formular.test.tsx:196-217`, `ustidnr-karte.test.tsx:79` grün.

### AC/EC im Umfang des Diffs
- [x] **AC-15** — Normalweg unverändert (`kunden.actions.ts:93,114,135`); Test `kunden.actions.test.ts:53`
- [x] **AC-16** — Revalidierung nach `geprueft` (`:154-155`), Ausfall bleibt ein Fehler (`:151`); Tests `:149`, `:182`
- [x] **AC-17** — beide Knopftexte und Sperre wie neu gefasst (siehe BUG-4); 10-Sekunden-Grenze nicht im Diff — unverändert seit der Messung im Vorbericht (10002/10009 ms)
- [x] **AC-18** — Fehler nach dem Anlegen bleibt `ok: true` mit `nicht_abgeschlossen` (`:94-103`), die neue Bedingung betrifft nur das Protokoll; Tests `:104,110,127,134`
- [x] **AC-21** — `gedrosselt` zeigt die Meldung, Seite existiert weiter (`ustidnr-karte.tsx:40`)
- [x] **EC-1** — `DienstNichtErreichbar` bei Status 0 oder ≥ 500 unverändert (`kunden.data.ts:31`), nicht doppelt protokolliert (`kunden.actions.ts:99`); Tests `kunden.actions.test.ts:73,115`, `kunden.data.test.ts:101`
- [ ] **EC-3** — „Erneut prüfen“: PASS (`kunden.actions.ts:153`, `ustidnr-karte.tsx:41`, Test `kunden.actions.test.ts:187`; Garantie `on delete cascade` in `supabase/migrations/20261218090000_kunden.sql:93-94`). Speicherweg: FAIL, siehe **BUG-16** (Low). Gespeichert wird in keinem Fall etwas.
- [x] **EC-6** — `unstable_rethrow` bleibt erste Anweisung im `catch` (`kunden.actions.ts:95`), vor der Marken-Prüfung; Tests `:90`, `:143`
- [x] Andere Aufrufer von `ablehnen` (8 Stellen in `kunden.data.ts`): die Marke wirkt nur in `kunden.actions.ts:99` (`grep -rn "protokolliert" src | grep -v test`); Weg über `mitDienstfehler` und `(geschuetzt)/error.tsx` unverändert

### Neuer Fund (nicht blockierend, Deferred)
- [ ] **BUG-16** (Low): Eintrag unter „Gefundene Fehler“. Älter als der Diff (stand bisher nur unter „Außerdem bemerkt“). Nach der Regel für Nachprüfungen startet das keine neue Runde.

### Sicherheit (`prototype`) — 6 geprüft, NOT VERIFIED der Rest
- [x] Geheimnisse im Diff `b01c688..HEAD`: 0 Treffer; im ganzen Verlauf 8 Zeilen, alle Platzhalter oder Doku; im Client-Bundle (`.next/static`, `.next/dev/static`): 0 Dateien, auch nicht der Fehlertext oder die Marke (`kunden.data.ts:1` `server-only`)
- [x] Protokolle ohne Kundendaten: `kunden.data.ts:30` (Aktion, Code, Status), `kunden.actions.ts:100` (`code || name`), Fehlertext `:33` nur mit fester Aktionsbezeichnung
- [x] Keine Zugangs- oder Personendaten in URLs (SEC-05): Diff ohne Formular; alle 3 `<form>` mit `method="post"`
- [x] Unangemeldet: `/`, `/kunden`, `/kunden/neu`, `/kunden/<uuid>`, `/kunden/<uuid>/bearbeiten`, `/kunden/keine-uuid`, `/firmendaten`, `/rechnungen` → 307 auf `/anmelden`, auch mit `RSC: 1` und gefälschtem Auth-Cookie
- [x] Diff ändert weder Zugriff, Datenschicht-Rechte noch Konfiguration; keine Assertion abgeschwächt
- [x] Brute Force: entfällt (PROJ-3 prüft keine Zugangsdaten, Anmeldung nicht im Diff)
- [!] Zwei Konten, Einschleusung per POST, Rate-Limit, Antworten zur Laufzeit, Header: NOT VERIFIED — prototype

### Regression (PROJ-1, PROJ-2; nichts „Deployed“)
- [x] Suite 231 grün; `/anmelden`, `/registrieren` → 200 mit `method="post"` und Turnstile; Diff berührt weder App-Rahmen, Anmeldung, `proxy.ts`, Migration noch `firmendaten.*`
- [!] Angemeldete Wege von PROJ-1 und PROJ-2: NOT VERIFIED — keine Zugangsdaten

### Nicht geprüft in dieser Nachprüfung
- [!] Alle Laufzeitprüfungen hinter der Anmeldung (AC-15, AC-16, AC-17 Knopfzustand, AC-18, AC-21, EC-1, EC-3, EC-6): keine Zugangsdaten
- [!] Dass Next 16 ohne `revalidatePath` die Seite nicht neu rendert (Grundlage von BUG-1/BUG-14): aus Code und Framework abgeleitet, nicht beobachtet
- [!] Protokollzeilen in der echten Server-Konsole: nur mit `console.error`-Spy in Tests belegt
- [!] Cross-Browser, Breiten 375 / 768 / 1440 px: kein Browser

## Nachprüfung nach den Fixes von BUG-12 und BUG-16 (2026-12-18)

**Art:** Nachprüfung (Re-verification). Anlass: `/build PROJ-3 deferred` für BUG-12 und BUG-16 (Commit `1ef44b1`).
**Umfang:** `git diff --stat a9cf7f8..HEAD` → 6 Dateien, +48/−4. Produktionsdateien: `src/features/kunden/kunden-formular.tsx`, `src/features/kunden/kunden.actions.ts`. Dazu `design.md` und zwei Testdateien. Kein gemeinsamer Code, keine Migration. Ein unabhängiger Prüflauf mit allen drei Bereichen, zusammengeführt von der Hauptsitzung.
**Unverändert seit `a9cf7f8`, nicht erneut geprüft:** alle übrigen AC und EC. Migrationsprüfung entfällt; Produktions-Build nicht erneut (beim Build lief `npm run check` mit Exit 0).
**Suite einmal vorab (Hauptsitzung):** `npm test` → 34 Dateien, 233 Tests grün. Einzeln: `kunden-formular.test.tsx` und `kunden.actions.test.ts` 41/41.
**Rot-Beweis:** Stand `HEAD` in einer Kopie im Scratchpad, die zwei Produktionsdateien auf `a9cf7f8` zurückgesetzt → genau die 2 neuen Tests rot, 39 grün. Lücke: Wird `setKundeFehlt(false)` (`kunden-formular.tsx:52`) entfernt, bleibt jeder Test grün; das Zurücksetzen der Meldung ist ungetestet.

### Geschlossen
- [x] **BUG-12** — `design.md:37` stimmt mit `kunde-loeschen-dialog.tsx` überein (Titel `:75`, drei Zeilen `:77-81`, Knopf „Löschen“/„Lösche …“ `:92`, „Abbrechen“ `:90`); `design.md:287-289` vermerkt die Änderung an `seitenkopf.tsx` (PROJ-2). Sweep `grep -rn "endgültig\|Kunde löschen?" features docs src` → 9 Treffer, kein Widerspruch
- [x] **BUG-16, Anlegen** — Sweep `grep -c "kunde_fehlt" src/features/kunden/kunden-formular.tsx` → 1 (`:58`, eigener Zweig vor `ergebnis.ok`): kein Toast, kein `router.push`, kein „Erneut versuchen“ (der Alert `:196-200` hat keinen Knopf); Test `kunden-formular.test.tsx:161-171`, auf dem alten Code rot

### Nur zum Teil behoben
- [ ] **BUG-16, Ändern** — `kundeAendern` ruft bei `kunde_fehlt` weiter `revalidatePath('/kunden')` auf (`kunden.actions.ts:137`). In Next 16.5.3 rendert jede Revalidierung die offene Seite neu, nicht nur den genannten Pfad (`node_modules/next/dist/server/web/spec-extension/revalidate.js:184`, `server/app-render/action-handler.js:1008`); `[id]/bearbeiten/page.tsx:15` liefert dann `notFound()`. Test-App im Scratchpad (Next 16.5.3): Aktion mit `revalidatePath('/kunden')` → Header `x-action-revalidated: 1`, Antwort mit 404-Seite; ohne Revalidierung nur `{"ok":true,"art":"kunde_fehlt"}`. Als **BUG-17** erfasst. Im Browser der App NOT VERIFIED.

### Neue Funde (nicht blockierend, Deferred)
- [ ] **BUG-17**, **BUG-18** (beide Low): Einträge unter „Gefundene Fehler“. Nach der Regel für Nachprüfungen startet das keine neue Runde.

### AC/EC im Umfang des Diffs
- [ ] **EC-3** — „Erneut prüfen“: PASS (`kunden.actions.ts:154`, keine Revalidierung; in der Test-App belegt). Anlegen: PASS (Code/Test). Ändern: FAIL, BUG-17. Garantie „nichts gespeichert“: Fremdschlüssel mit Kaskade `supabase/migrations/20261218090000_kunden.sql:93-94`
- [x] **AC-8** — Feldfehler-Zweig (`kunden-formular.tsx:67-70`) unverändert; Test „zeigt Feldfehler des Servers an den Feldern (AC-8)“ grün
- [x] **AC-9, AC-10** — Pfad mit `pruefung: null` revalidiert wie zuvor (`kunden.actions.ts:137,139`); Tests grün
- [x] **AC-15** — Normalweg `geprueft` → „Kunde gespeichert.“ und Wechsel (`kunden-formular.tsx:62-66`), `kunden.actions.ts:139` revalidiert weiter
- [x] **AC-17** — Knopftext und Sperre (`kunden-formular.tsx:213-214`) nicht im Diff; Formulartests 14/14 grün
- [x] **AC-18** — `nicht_abgeschlossen`: Warnung und Wechsel (`:65-66`); Test `kunden.actions.test.ts:134-142`
- [x] **AC-21** — `gedrosselt`: Warnung `:64`, Wechsel unverändert
- [x] **EC-6** — `unstable_rethrow` unverändert (`kunden-formular.tsx:74-77`, `kunden.actions.ts:55,95`); Test grün

### Sicherheit (`prototype`) — 6 geprüft, NOT VERIFIED der Rest
- [x] Geheimnisse im Diff `a9cf7f8..HEAD`: 0 Treffer; im ganzen Verlauf 4 Zeilen, nur Dokumentation oder Kommentar; im Client-Bundle (`.next/static`, `.next/dev/static`): 0 Dateien
- [x] Keine Zugangs- oder Personendaten in URLs (SEC-05): `kunden-formular.tsx:116` `<form method="post" onSubmit>`, kein neues Formular; `/anmelden`, `/registrieren` 200 mit `method="post"` und Turnstile
- [x] Unangemeldet: `/`, `/kunden`, `/kunden/neu`, `/kunden/<uuid>`, `…/bearbeiten`, `/firmendaten`, `/rechnungen` → 307 auf `/anmelden`, auch mit `RSC: 1` und gefälschtem Cookie
- [x] Der Diff fügt kein `console.*` hinzu (`git diff a9cf7f8..HEAD -- src | grep console` → 0)
- [x] Tests nicht abgeschwächt: nur Zeilen hinzugefügt (13/0 und 9/0), kein `.skip`/`.only`
- [x] Brute Force: entfällt (Anmeldung nicht im Diff)
- [!] Zwei Konten, Einschleusung per POST, Rate-Limit, Antworten zur Laufzeit, Header: NOT VERIFIED — prototype

### Regression (PROJ-1, PROJ-2; nichts „Deployed“)
- [x] Suite 233 grün; `/anmelden`, `/registrieren` → 200; Diff berührt weder Rahmen, `proxy.ts`, Anmeldung noch Migration; andere Verbraucher von `kunden.actions` nutzen unveränderte Exporte
- [!] Angemeldete Wege von PROJ-1 und PROJ-2: NOT VERIFIED — keine Zugangsdaten

### Nicht geprüft in dieser Nachprüfung
- [!] Alle Laufzeitprüfungen hinter der Anmeldung (AC-8, AC-9, AC-15, AC-17 Knopfzustand, AC-18, AC-21, EC-3, EC-6): keine Zugangsdaten
- [!] BUG-17 in der Calculum-Seite selbst: kein Browser; belegt durch Framework-Quelltext und Test-App
- [!] Darstellung, Breiten 375 / 768 / 1440 px, Cross-Browser, Vorlesen des neuen Alerts: kein Browser, kein Screenreader

## Nachprüfung nach den Fixes von BUG-17 und BUG-18 (2026-12-19)

**Art:** Nachprüfung (Re-verification). Anlass: `/build PROJ-3 deferred` für BUG-17 und BUG-18 (Commit `72cd686`). Der Bericht wurde zuletzt mit `16ca6ca` geschrieben.
**Umfang:** `git diff --stat 16ca6ca..HEAD` → 5 Dateien, +42/−6. Produktionsdateien: `src/features/kunden/kunden.actions.ts`, `src/features/kunden/kunden-formular.tsx`. Dazu `features/INDEX.md` und zwei Testdateien. Keine Migration, kein `proxy.ts`, nichts unter `lib/auth` oder `lib/supabase`. Ein unabhängiger Prüflauf mit allen drei Bereichen (Akzeptanz → Sicherheit → Regression), zusammengeführt von der Hauptsitzung.
**Unverändert seit `16ca6ca`, nicht erneut geprüft:** alle übrigen AC und EC. Migrationsprüfung und Produktions-Build nicht erneut: der Diff berührt weder das Schema noch den Build; der Dev-Server des Nutzers belegt `.next`.
**Suite einmal vorab (Hauptsitzung):** `npm test` → 34 Dateien, 236 Tests grün, Exit 0 (Log: `/private/tmp/claude-501/s/054877790905/scratchpad/npm-test.log`). Einzeln in einer Kopie von `HEAD`: `kunden.actions.test.ts` 28/28, `kunden-formular.test.tsx` 16/16. Außerdem `npm run typecheck`, `npm run lint`, `npm run check:structure`: alle Exit 0.

### Geschlossen
- [x] **BUG-17** — Sweep `grep -rn "revalidatePath(" src --include='*.ts' | grep -v "\.test\."` erneut: 7 Treffer, wie zuvor. `kunden.actions.ts:140-141` (`kundeAendern`) liegen jetzt hinter der Sperre `:139` (`if (pruefung?.art === 'kunde_fehlt') return …`); `:157-158` (`ustIdnrPruefen`) hinter `:156`. Ausnahmen: `:115` (`kundeAnlegen`, offene Seite `/kunden/neu` hat kein `notFound()`), `:173` (`kundeLoeschen`, nur Erfolgszweig, danach Wechsel auf `/kunden`), `firmendaten.actions.ts:31`. Die Zweige `kunde_nicht_gefunden` (`:124`, `:132`, `:150`) kehren alle vor jeder Revalidierung zurück. Weitere Aktionen: `konto.actions.ts` hat kein `revalidatePath`. Framework-Beleg (Next 16.5.3): ohne Revalidierung kein Neu-Rendern der offenen Seite (`node_modules/next/dist/server/app-render/action-handler.js:975,1008`). In der App selbst NOT VERIFIED (kein Browser)
- [x] **BUG-18** — Sweep `grep -rn "setDienstfehler(ergebnis.meldung)" src --include='*.tsx' | grep -v "\.test\."` erneut: 2 Treffer (`kunden-formular.tsx:75`, `firmendaten-formular.tsx:53`). Der Sweep kann den Zweig nicht von seinem Inhalt unterscheiden; `:75` ist jetzt **begründete Ausnahme**: `SpeicherErgebnis` kennt nur drei Fehlercodes (`kunden.actions.ts:29-34`), `eingabe_ungueltig` geht nach `:70`, `kunde_nicht_gefunden` nach `:67-69` (`setKundeFehlt(true)`), `:75` erreicht nur noch `dienst_nicht_erreichbar`; Typprüfung Exit 0. Alert ohne Knopf `:199-203`. Weitere Wiederholknöpfe: `grep -rn "Erneut versuchen" src --include='*.tsx'` → `zugangs-formular.tsx:80-84` (nur `dienst_nicht_erreichbar`), `firmendaten-formular.tsx:177` (nur `dienst_nicht_erreichbar`), keine weitere Stelle dieser Fehlerart
- [x] **Zurücksetzen der Meldung** — `setDienstfehler(null)` und `setKundeFehlt(false)` stehen vor jedem Serveraufruf (`kunden-formular.tsx:51-52`); jeder Zweig setzt danach höchstens eines von beiden, auch der `catch`. Meldung „existiert nicht mehr“ und „Erneut versuchen“ erscheinen nie zugleich (aus dem Code abgeleitet, nicht beobachtet)

### AC/EC im Umfang des Diffs
- [x] **EC-3** — Ändern während VIES: `kunden.actions.ts:139`, `kunden-formular.tsx:58-61`. Ändern nach dem Löschen: `kunden.actions.ts:124/132` → `kunden-formular.tsx:67-69`. Anlegen: `:58-61` (Test `kunden-formular.test.tsx:162`). „Erneut prüfen“: `kunden.actions.ts:156`, `ustidnr-karte.tsx:41` (Tests `ustidnr-karte.test.tsx:104,112-113`). Garantie „nichts gespeichert“: Fremdschlüssel mit Kaskade `supabase/migrations/20261218090000_kunden.sql:93-94`; das INSERT des Verlaufs scheitert mit `23503`, daraus wird `kunde_fehlt` (`kunden.data.ts:139`). Erfüllt `design.md:282-286`
- [x] **Übersprungene Revalidierung bei `kunde_fehlt`** — keine veralteten Daten: kein `use cache`, kein `unstable_cache`, kein `export const dynamic` in `src` (0 Treffer); Seiten sind dynamisch (`createClient` liest Cookies, `src/lib/supabase/server.ts:10`); Client-Router-Cache `staleTimes.dynamic: 0` ist Standard (`node_modules/next/dist/server/config-shared.js:269-271`), `next.config.ts` ändert nichts; der löschende Tab revalidiert selbst (`kunden.actions.ts:173`)
- [x] **AC-9, AC-10, AC-20** — `kundeAnlegen` unverändert (`:106-118`); bei `null`, `geprueft`, `gedrosselt`, `nicht_abgeschlossen` laufen weiter beide Revalidierungen (`:140-141`); `pruefungNoetig` unverändert (`:134`); Tests „prüft nur bei geänderter Nummer neu (AC-10, AC-20)“ und „prüft bei gelöschter Nummer nicht (AC-20)“ grün
- [x] **AC-11** — vom Diff nicht berührt; Test `anlegen.mock.calls[0][0]` → `ust_idnr: 'DE123456789'` grün
- [x] **AC-17** — Knopftext und Sperre `kunden-formular.tsx:216-217` unverändert; der neue Zweig ändert `laeuft` nicht. Knopfzustand zur Laufzeit NOT VERIFIED

### Rot-Beweis der neuen Tests (Kopie von `HEAD` im Scratchpad, Arbeitsbaum unverändert)
- [x] `kunden.actions.test.ts` „lädt … gar nichts neu (BUG-17, EC-3)“: mit `kunden.actions.ts` aus `16ca6ca` **rot** (1 failed / 27 passed, „expected vi.fn() to not be called at all, but actually been called 1 times“). Er prüft nur den Mock-Aufruf; den Rückgabewert prüft der Nachbartest BUG-16 (`:156-163`, `toMatchObject({ ok: true, pruefung: { art: 'kunde_fehlt' } })`)
- [x] `kunden-formular.test.tsx` „meldet beim Ändern einen gelöschten Kunden ohne ‚Erneut versuchen‘ (BUG-18, EC-3)“: mit `kunden-formular.tsx` aus `16ca6ca` **rot** (1 failed / 15 passed); prüft den dargestellten Wert, nicht nur Mocks
- [x] `kunden-formular.test.tsx` „räumt die Meldung … beim nächsten Absenden weg (BUG-17)“: schließt die Lücke aus der Nachprüfung vom 2026-12-18 (Zurücksetzen von `kundeFehlt`). Ohne `setKundeFehlt(false)` **rot** (1 failed / 15 passed). Das Label „(BUG-17)“ ist missverständlich, der Test prüft das Zurücksetzen im Client, nicht den Server-Fix; kosmetisch
- [x] Tests nicht abgeschwächt: `git diff 16ca6ca..HEAD --numstat` auf die Tests → 25/0 und 7/0, nur Zeilen hinzugefügt; `.skip(` und `.only(` 0 Treffer

### Neue Funde
Keine. Zwei Hinweise, keine Fehler: Sweep von BUG-18 liefert textlich weiter 2 Treffer (Ausnahme oben begründet); der Testname „(BUG-17)“ im Formulartest ist missverständlich.

### Sicherheit (`prototype`) — 6 geprüft, NOT VERIFIED der Rest
- [x] Geheimnisse in `git log -p 16ca6ca..HEAD`, nur hinzugefügte Zeilen (Muster `sk_`, `eyJ…`, `service_role`, `SUPABASE_SERVICE`, `api_key=`, `secret=`, `password=`, `token=`, `-----BEGIN`): 0 Treffer; Client-Bundle (`.next/static`, `.next/dev/static`) auf `service_role|SUPABASE_SERVICE_ROLE|TURNSTILE_SECRET`: 0 Dateien; in `src` nur `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`
- [x] Der Diff fügt kein `console.*` hinzu: 0 Treffer
- [x] Unangemeldet per `curl`: `/kunden`, `/kunden/neu`, `/kunden/<uuid>`, `…/bearbeiten` (auch mit `RSC: 1`) und `/firmendaten` → 307 auf `/anmelden`; `/anmelden` → 200
- [x] Keine Zugangsdaten in URLs: kein neues Formular, `kunden-formular.tsx:119` `method="post"`; Brute Force entfällt (Anmeldung nicht im Diff)
- [x] Keine Änderung an Zugriff, Validierung oder Datenschicht: `git diff 16ca6ca..HEAD --name-only` → keine Migration, keine Policy, kein `proxy.ts`, nichts unter `lib/auth` oder `lib/supabase`
- [x] Keine Aufzählung fremder Kunden-IDs (aus dem Code abgeleitet): fremde, nicht vorhandene und ungültige ID ergeben dieselbe Antwort `kundeNichtGefunden()` mit demselben Text (`kunden.actions.ts:45,48,124,132,150`); `kundeLaden` liefert `null` bei ungültiger UUID (`kunden.data.ts:54`) und per RLS bei fremden Zeilen (Migration `:37-40`, `:47-51`); `kunde_fehlt` ist nur nach erfolgreichem eigenen `kundeLaden` erreichbar; die Meldungen enthalten keine Kundendaten. Antwortzeit-Unterschied nicht gemessen
- [!] Zwei Konten, Einschleusung per POST, Rate-Limit, JSON-Antworten zur Laufzeit, Header: NOT VERIFIED — prototype

### Regression (PROJ-1, PROJ-2; nichts „Deployed“)
- [x] Suite 236 grün. `kundeAnlegen`, `ustIdnrPruefen`, `kundeLoeschen`, `firmendaten.actions.ts`, `ustidnr-karte.tsx` sind laut `git diff 16ca6ca..HEAD` unverändert; Exporte und Typen von `kunden.actions.ts` unverändert (Typprüfung Exit 0); einschlägige Tests `kunden.actions.test.ts:87-88` (Anlegen mit `kunde_fehlt`) und `:202-206` (Erneut prüfen ohne Neuladen) grün
- [!] Angemeldete Wege von PROJ-1 und PROJ-2 zur Laufzeit: NOT VERIFIED — keine Zugangsdaten

### Nicht geprüft in dieser Nachprüfung
- [!] EC-3, AC-9, AC-10, AC-17 (Knopfzustand) und AC-20 zur Laufzeit in angemeldeter Sitzung: keine Zugangsdaten, kein Browser, kein Schreiben in die Live-Datenbank (ADR-001)
- [!] BUG-17 in der Calculum-Seite selbst, also ob die Meldung beim Ändern im Browser stehen bleibt: kein Browser. Belegt durch Code, Unit-Test und Next-Quelltext. Die Test-App aus der Nachprüfung vom 2026-12-18 wurde nicht neu gebaut
- [!] Darstellung des Alerts, Vorlesen durch Screenreader, Breiten 375 / 768 / 1440 px, Cross-Browser: kein Browser
- [!] `npm run build`: nicht ausgeführt (der Dev-Server des Nutzers belegt `.next`; der Diff berührt keine Build-Konfiguration)
- [!] Offene Beobachtung (kein Fehler, nicht provoziert): Erneuert der Supabase-Client in einer Aktion das Sitzungs-Cookie (`src/lib/supabase/server.ts:20-22`), markiert Next die Aktion als revalidiert (`node_modules/next/dist/server/web/spec-extension/adapters/request-cookies.js:125-130`), die offene Seite würde neu gerendert und ihr `notFound()` ersetzte die EC-3-Meldung. Das tritt nur auf, wenn `proxy.ts` die Sitzung vorher nicht erneuert hat. Siehe „Außerdem bemerkt“
- Hinweis: `kundeLoeschen` meldet bei einem schon gelöschten Kunden „Kunde gelöscht.“ (`kunden.data.ts:108-117`, DELETE ohne getroffene Zeile ist kein Fehler); idempotent, vermutlich gewollt

## E2E-Tests
- Status: **nicht gelaufen** (`/e2e-tests` für kritische Abläufe; es gibt noch keine Playwright-Suite unter `tests/`)

## Nicht geprüft in diesem Lauf

- [!] Alle angemeldeten Seiten und ihre Darstellung (AC-1 bis AC-13, AC-15 bis AC-22 live) für die Prüfer — keine Zugangsdaten, kein Schreiben in die einzige Cloud-Datenbank. **Nutzertest:** Alle Schritte sind bestätigt (1 bis 7), Schritt 5 mit BUG-8 und Schritt 4 mit BUG-5 auf dem Mac.
- [!] AC-14 — erst mit PROJ-4 prüfbar (Spec)
- [!] AC-23 und AC-26 zur Laufzeit (Änderungs-/Löschversuch am Verlauf und Abfrage als zweites Konto direkt bei Supabase) — keine Zugangsdaten; die Policies wurden nur als Datei gelesen
- [!] Ob `20261218090000_kunden.sql` in der Cloud-Datenbank genau so liegt — kein Datenbankzugang für die Prüfer. Beim Einspielen am Build-Tag wurden beide Tabellen per MCP geprüft und der Sicherheitshinweis zeigte nur die bekannte Warnung „Leaked Password Protection disabled“.
- [!] AC-21 elfte Prüfung in echter Sitzung, EC-6 mit echter abgelaufener Sitzung
- [!] Breiten 375 / 768 / 1440 px einzeln — kein Browser; der Nutzer hat Test 4 insgesamt bestanden
- [!] AC-4 Klick irgendwo in der Zeile (`position: relative` auf `<tr>`), AC-17 Knopfzustand, BUG-1 im Browser
- [x] Browserkonsole (Pflicht aus der globalen CLAUDE.md) — **vom Nutzer bestätigt** am 2026-12-18 (Nutzertest 7), Mac/Safari und iPhone: keine roten Fehler auf den von ihm besuchten Seiten. Die Prüfer hatten keine DevTools.
- [!] Server-Aktionen ohne Sitzung zur Laufzeit — auf dem Dev-Server ist das Aktionen-Manifest für die Kundenseiten noch nicht kompiliert, ein POST mit erfundener ID ergibt nur 400. Durch Code und `kunden.actions.test.ts:88` belegt.
- [!] Seitenübergreifend: Cross-Browser (Chrome, Firefox, Safari) — kein Browser

## Unit-Tests (Step 6)

- Neu: `kunden.data.test.ts` → „nennt die Namen anderer Kunden mit derselben USt-IdNr. und schließt den eigenen aus (AC-12)“. Vorher hatte weder der Hinweis noch `andereKundenMitNummer` einen Test.
- **Rotbeweis** (nur diese Datei): Die Ausschlusszeile des eigenen Kunden entfernt und die Trefferliste gekürzt → der Test schlägt fehl (`expected [ 'Filiale Nord' ] to deeply equal [ 'Filiale Nord', 'Filiale Süd' ]`), danach Original wiederhergestellt → 10 von 10 Tests grün, `git diff` auf `kunden.data.ts` leer. Die Prüfung der Aufrufschritte (`eq`, `neq`) wurde dabei nicht einzeln rot gemacht, weil die erste Zeile schon abbrach.
- Mit dem Fix von BUG-3 kamen 6 Tests dazu (5 in `kunden.actions.test.ts`, 1 in `kunden-formular.test.tsx`). In der Nachprüfung wurden sie einzeln gebrochen und wurden rot, siehe Nachprüfung.

## Gefundene Fehler

#### BUG-1: Meldung „Dieser Kunde existiert nicht mehr“ verschwindet
- **Schweregrad:** Low
- **Status:** Closed (Nachprüfung 2026-12-18, Fixes `0d83e2a` und `3e27680`; Rest im Speicherweg als BUG-16)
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
- **Status:** Closed (Nachprüfung 2026-12-18)
- **Class:** Ein Abbruch durch das Zeitlimit beim Lesen des Antwortinhalts wird als „unerwartete Antwort“ eingeordnet
- **Control / AC:** AC-17
- **Sweep:** `grep -rn "\.json()" src --include=*.ts | grep -v .test.` — 1 Treffer (`vies.integration.ts:66`)
- **Schritte:** Antwortkopf kommt, der Inhalt stockt. Erwartet: „VIES hat nicht geantwortet, bitte später erneut prüfen“ (Zeitüberschreitung). Tatsächlich nach 10007 ms „VIES hat unerwartet geantwortet“ (`antwort_unerwartet`), weil das `catch` um `antwort.json()` (`vies.integration.ts:65-68`) den Fehlernamen `TimeoutError`/`AbortError` nicht auswertet. Wie `abruf` es beim ersten Aufruf tut (`:56-62`). Probe: `INHALT_STOCKT {"ergebnis":"nicht_pruefbar","grund":"antwort_unerwartet"} 10007ms`. Die Prüfung endet trotzdem als „Nicht prüfbar“, nur der Grundtext ist falsch.

#### BUG-3: Erneutes Absenden nach einem Teilerfolg legt den Kunden doppelt an
- **Schweregrad:** Medium
- **Status:** Closed (2026-12-18, Nachprüfung des Fixes `d80bab3`; Restfälle als BUG-6)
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
- **Status:** Closed (Nachprüfung 2026-12-18: Spec per `/refine` angepasst, Commit `390adb8`; Code, Spec und Design stimmen überein)
- **Class:** Abweichung des Builds von der Spec, nur im Design notiert
- **Control / AC:** AC-17
- **Sweep:** `grep -rn "prüfe …\|Prüfe …" src --include=*.tsx | grep -v .test.` — 2 Treffer
- **Schritte:** AC-17 verlangt „Prüfe …“. Bei der automatischen Prüfung nach dem Speichern zeigt der Formularknopf „Speichere und prüfe …“ (`kunden-formular.tsx:199`). Das steht unter „Umsetzungshinweise“ im Design, die Spec wurde nicht angepasst. Entscheidung offen: Spec per `/refine` anpassen oder den Text ändern.

#### BUG-5: Ein Klick in der Kundenliste öffnet immer den untersten Kunden
- **Schweregrad:** High
- **Status:** Closed (Nachprüfung 2026-12-18, Fix `e81a0f0`; Mac/Safari vom Nutzer bestätigt)
- **Class:** Zeilenlink als absolut positioniertes Überlagerungselement (`after:absolute after:inset-0`), das `position: relative` auf einer Tabellenzeile als Bezugsrahmen voraussetzt; in manchen Browsern (vor allem Safari) ist die Tabellenzeile dafür kein verlässlicher Bezugsrahmen
- **Control / AC:** AC-4 (und die Liste als Einstieg zu AC-10 bis AC-17)
- **Sweep:** `grep -rn "after:absolute after:inset-0" src --include=*.tsx | grep -v "\.test\.\|components/ui"` — 1 Treffer (`kunden-liste.tsx:61`); `position: relative` auf der Zeile steht in `:58`
- **Schritte:**
  1. Mindestens zwei Kunden anlegen und die Liste `/kunden` öffnen.
  2. Auf irgendeinen Kunden klicken.
  3. Erwartet: Der angeklickte Kunde öffnet sich.
  4. Tatsächlich (vom Nutzer beobachtet, 2026-12-18, **Mac/Safari**): Es öffnet sich immer der unterste Kunde. **Auf dem iPhone lässt sich jeder Kunde korrekt öffnen (Nutzer, 2026-12-18).**
- **Ursache (aus dem Code abgeleitet, nicht im Browser nachgestellt):** Jeder Link überdeckt mit seinem `::after` den nächsten positionierten Vorfahren. Ist die Zeile keiner, überdecken alle Links dieselbe große Fläche, und der zuletzt gezeichnete (unterste) liegt oben. **Nicht bestätigt:** Dass es auf dem iPhone geht und auf dem Mac nicht, passt zu einer Browserversion, die die Zeile nicht als Bezugsrahmen nimmt, ist aber kein Beweis; die Ursache kann auch am Layout (Breite, Zeigergerät) liegen. Die Links selbst zeigen auf die richtigen Kunden (`kunden-liste.test.tsx:34`); ein Test ohne Browser rechnet kein Layout und sieht den Fehler nicht.
- **Hinweis für die Behebung:** Der Test muss die Struktur prüfen (zum Beispiel ein Link in jeder Zelle der Zeile oder ein Zeilenklick, der selbst zum Kunden führt), weil kein Test hier Layout sieht. Der Nachweis, dass es behoben ist, ist ein erneuter Klick auf jeden Kunden auf dem Mac in Safari, wo der Fehler auftritt; das iPhone zeigt ihn nicht.
- **Workaround:** Mit der Suche auf einen Kunden eingrenzen, dann ist er der unterste. Vom Nutzer bestätigt (Nutzertest 4, 2026-12-18): Mit der Namensuche auf einen Kunden eingegrenzt öffnet sich seine Seite richtig. Das passt zur Ursache.

#### BUG-6: Doppeltes Anlegen bei verlorener Antwort oder Sitzungsende direkt nach dem Anlegen
- **Schweregrad:** Low
- **Status:** Deferred (Entscheidung des Nutzers 2026-12-18: als bekannt belassen, keine Änderung der Spaltenrechte; `/build` fasst es nicht an)
- **Class:** Wie BUG-3: Mehrstufige Anlege-Aktion, deren Wiederholung nach einem Teilerfolg doppelt anlegt (Restfälle, die der Fix nicht erfasst)
- **Control / AC:** AC-6, EC-6
- **Sweep:** `grep -rn "\.insert(" src --include=*.ts | grep -v .test.` — 2 Treffer (`kunden.data.ts:89`, `:131`)
- **Fälle (aus dem Code abgeleitet, nicht provoziert):**
  1. *Verlorene Antwort:* Das Anlegen geht in der Datenbank durch, die Antwort geht verloren (Abbruch nach 10 s, `src/lib/supabase/server.ts:15`; Status 0 oder 5xx). `ablehnen` wirft `DienstNichtErreichbar` (`kunden.data.ts:31`), das Formular zeigt „Erneut versuchen“, das zweite Absenden legt doppelt an. Im Design bewusst als „nicht abgedeckt“ vermerkt (`design.md:280-281`); eine Behebung bräuchte eine vom Browser vergebene Kennung und damit andere Spaltenrechte (SEC-08, ausdrückliche Zustimmung).
  2. *Sitzung endet zwischen den zwei Schritten:* `pruefungSpeichern` ruft erneut `angemeldetenNutzerHolen` auf (`kunden.data.ts:129`); führt das zur Weiterleitung, ist der Kunde schon angelegt, der Nutzer erfährt es nicht (`kunden.actions.ts:95` reicht sie bewusst weiter). Zeitfenster: Millisekunden.

#### BUG-7: Neuer Sammel-`catch` verschluckt unerwartete Fehler ohne Protokoll
- **Schweregrad:** Low
- **Status:** Closed (Nachprüfung 2026-12-18; Doppelprotokoll siehe BUG-15)
- **Class:** Sammel-`catch` auf dem Server wandelt unerwartete Ausnahmen ohne Protokoll in ein Ergebnisobjekt
- **Control / AC:** Design „Unerwarteter Fehler: wird nicht verschluckt … Der Server protokolliert einmal mit Fehlercode und Quelle“ (`design.md:122-123`)
- **Sweep:** `grep -rn "catch" src --include=*.ts | grep -v "\.test\."` — 7 Treffer in Server-Dateien; ohne Protokoll und ohne Typfilter fängt nur `kunden.actions.ts:94` alles ab (die anderen fangen nur `DienstNichtErreichbar`, protokollieren oder sind gewollte Wege zu „nicht prüfbar“)
- **Schritte (aus dem Code abgeleitet, nicht provoziert):** In `pruefungDurchfuehren` tritt nach dem Anlegen eine Ausnahme auf, die nicht aus Supabase kommt (zum Beispiel ein Programmfehler in `viesPruefen`). Die Aktion meldet `nicht_abgeschlossen`, Konsole und Fehlerseite zeigen nichts. Supabase-Fehler sind unproblematisch: Sie werden schon in `kunden.data.ts:30` mit Code und Status protokolliert. Folge: Ein dauerhafter Programmfehler in der Prüfung bliebe unbemerkt; jede Neuanlage endete mit „ließ sich nicht prüfen“.

#### BUG-8: Langer Kundenname läuft im Lösch-Fenster aus dem Rahmen
- **Schweregrad:** Low
- **Status:** Closed (Nachprüfung 2026-12-18, Fixes `e81a0f0`, `45e1320`, `a14ef95`; iPhone vom Nutzer bestätigt, Mac im privaten Fenster geprüft)
- **Class:** Vom Nutzer eingegebener langer Text ohne Leerzeichen wird ohne Umbruchregel angezeigt, der Behälter wächst oder der Text läuft über
- **Control / AC:** AC-13 (Rückfrage mit Namen), EC-7 (lange Namen)
- **Sweep:** `grep -rn "{name}\|kunde\.name" src --include='*.tsx' | grep -v "\.test\."` — Stellen, die den Namen anzeigen: `kunde-loeschen-dialog.tsx:75` (kein Umbruch, **vom Nutzer beobachtet**); `seitenkopf.tsx:16-17` über `[id]/page.tsx:36` und `bearbeiten/page.tsx:20` (Titel und Beschreibung ohne Umbruchregel, **nicht beobachtet**, nach dem Code dieselbe Fehlerart); `[id]/page.tsx:67` hat `break-words`; die Liste kürzt (`truncate`, vom Nutzer bestätigt)
- **Schritte:**
  1. Einen Kunden mit sehr langem Namen anlegen (der Nutzer hat bis zur Grenze von 100 Zeichen getestet).
  2. Dessen Seite öffnen und „Löschen“ wählen.
  3. Erwartet: Das Fenster zeigt den Namen innerhalb des Rahmens, zum Beispiel umbrochen.
  4. Tatsächlich (vom Nutzer beobachtet, 2026-12-18, Mac/Safari; auf dem iPhone laut Nutzer gleiche Ergebnisse): Das Fenster zeigt den ganzen Namen und er läuft rechts aus dem Rahmen. Die Rückfrage kommt, und das Löschen funktioniert.
- **Ursache (aus dem Code abgeleitet, nicht im Browser nachgestellt):** Der Name steht als Fließtext im Beschreibungstext (`kunde-loeschen-dialog.tsx:75`). Eine Zeichenkette ohne Leerzeichen hat keine Umbruchstelle. Der Inhalt des Fensters ist ein Raster (`alert-dialog.tsx:55`, `grid w-full`), dessen Zellen nicht unter ihre Mindestbreite schrumpfen, deshalb wächst es oder der Text läuft über.
- **Hinweis für die Behebung:** `break-words` allein reicht in einem Raster oft nicht; eine Regel, die an beliebiger Stelle umbrechen darf (`overflow-wrap: anywhere`), oder `min-w-0` an der Zelle. Der Nachweis ist ein erneuter Blick im Browser mit einem Namen aus 100 Zeichen ohne Leerzeichen.

#### BUG-9: Ort, Kundenart und USt-IdNr.-Status sind für Screenreader unsichtbar
- **Schweregrad:** Medium
- **Status:** Closed (Nachprüfung 2026-12-18, Fix `8c58a56`)
- **Class:** `aria-hidden` auf einem Element, das sichtbaren, nirgends sonst in der Zeile vorhandenen Inhalt trägt, statt nur auf doppeltem oder dekorativem Inhalt
- **Control / AC:** AC-1 (Spalten und Status der Liste), `docs/design-system.md` (Status immer mit Text)
- **Sweep:** `grep -rn "aria-hidden" src --include='*.tsx' | grep -v "\.test\.\|components/ui" | grep -v "Icon aria-hidden\|Symbol aria-hidden"` → 1 Fund: `kunden-liste.tsx:19` (`ZeilenLink`, dreimal benutzt in `:78,83,86`); `ustidnr-status.tsx:7` ist nur eine Typangabe
- **Schritte:** 1. Liste mit mindestens einem Kunden öffnen. 2. Mit VoiceOver durch die Tabellenzellen gehen. 3. Erwartet: Ort, Kundenart und Status werden vorgelesen. Nach dem Code: Nur der Name wird gelesen, die drei anderen Zellen sind leer.
- **Beleg:** Probe im Scratchpad (`isInaccessible()` je Zelle): „Hamburg“, „Privatperson“, „Keine“, „Köln“, „Gültig“ → verborgen; zugängliche Treffer für „Gültig“ und „Köln“: 0. Mit einem echten Screenreader nicht geprüft.
- **Hinweis für die Behebung:** `aria-hidden` und `tabIndex` dürfen nicht über den Inhalt der Zelle liegen. Der Test muss den Zugriffsbaum prüfen (`getByRole('cell', { name: … })`), denn `getByText` sieht `aria-hidden` nicht und hat den Verlust nicht bemerkt.
- **Workaround:** Die Detailseite über den Namenslink öffnen.

#### BUG-10: Fokusrahmen des Namenslinks wird abgeschnitten
- **Schweregrad:** Medium
- **Status:** Closed (Nachprüfung 2026-12-18, Fix `8c58a56`; Tab-Durchgang vom Nutzer ohne Beanstandung)
- **Class:** Ein fokussierbares Element füllt einen Behälter mit `overflow: hidden` ohne Innenabstand, sodass der außen liegende Fokusrahmen abgeschnitten wird
- **Control / AC:** `docs/design-system.md:92-93` (Fokusring 2 px, 2 px Abstand, sichtbar); Bedienung per Tastatur
- **Sweep:** `grep -rn "truncate p-0\|p-0 truncate" src --include='*.tsx' | grep -v components/ui` → 2 Treffer: `kunden-liste.tsx:72` (betroffen, Namenslink fokussierbar), `:77` (Link mit `tabIndex=-1`, ohne Tastaturfolge)
- **Schritte:** 1. `/kunden` mit mehreren Kunden öffnen. 2. Mit Tab vom Suchfeld in die Tabelle gehen. 3. Erwartet: sichtbarer Ring um den Namen. Nach dem Code: kein sichtbarer Ring, weil die Zelle (`truncate` = `overflow: hidden`) den 2-px-Rahmen außerhalb des Links abschneidet. Vor dem Fix lag der Link inline in einer Zelle mit 8 px Innenabstand.
- **Hinweis für die Behebung:** Ring innen führen (`focus-visible:outline-offset-[-2px]` oder ein `ring-inset`) oder den Abschnitt der Zelle ohne `overflow: hidden` lassen. Der Nachweis ist ein Tab-Durchgang in Safari.

#### BUG-11: Lange Namen ohne Leerzeichen auf der Kundenseite können Spalte oder Hinweis sprengen
- **Schweregrad:** Low
- **Status:** Closed (Nachprüfung 2026-12-18; Darstellung im Browser nicht geprüft); war nicht beobachtet, aus dem Code vermutet, gleiche Fehlerart wie BUG-8
- **Class:** Vom Nutzer eingegebener langer Text ohne Leerzeichen in einem Raster mit `1fr`-Spalte, nur mit `break-words`
- **Control / AC:** EC-7 (lange Namen)
- **Sweep:** `grep -rn "break-words" src --include='*.tsx' | grep -v components/ui` → 2 Treffer: `[id]/page.tsx:67` (Name) und `:69` (Anschrift) in `sm:grid-cols-[10rem_1fr]` (`:63`); dazu `[id]/page.tsx:53` (Namen anderer Kunden im Hinweis zur doppelten USt-IdNr.) im `Alert`-Raster ohne Umbruchregel, vom Sweep von BUG-8 nicht erfasst
- **Ursache (vermutet):** `1fr` hat als Mindestbreite die Breite des Inhalts, `overflow-wrap: break-word` verkleinert sie nicht (derselbe Mechanismus wie in BUG-8). Nicht im Browser nachgestellt.
- **Hinweis für die Behebung:** `minmax(0,1fr)` und `[overflow-wrap:anywhere]` wie im Lösch-Fenster; Nachweis mit einem Namen aus 100 Zeichen ohne Leerzeichen.

#### BUG-12: Der Wortlaut des Lösch-Fensters steht in `design.md` anders
- **Schweregrad:** Low
- **Status:** Closed (Nachprüfung 2026-12-18, Fix `1ef44b1`)
- **Class:** Wortlaut der Oberfläche ändert sich ohne Eintrag in `design.md`
- **Control / AC:** AC-13 (Rückfrage; die Spec legt keinen Wortlaut fest, `spec.md:50`)
- **Sweep:** `grep -rn "endgültig\|Kunde löschen?" features docs src` → `design.md:37`, `tasks.md:30`, Code und Test
- **Befund:** `design.md:37` nennt „Bestätigen / Abbrechen“, der Knopf heißt „Löschen“ bzw. „Lösche …“ (`kunde-loeschen-dialog.tsx:92`); die neue Dreizeilenform steht in keinem Dokument. Kein Fehler im Programm. Außerdem wird `data-testid="kunde-name"` im Produktions-Bundle ausgeliefert (kosmetisch), und `seitenkopf.tsx` gehört nach `docs/app-shell.md` zu PROJ-2 und wurde in einem `fix(PROJ-3)` geändert (nur Umbruchregel; ob ein Vermerk bei PROJ-2 nötig ist, entscheidet der Nutzer).

#### BUG-13: Die Maus-Links der Zeile verlängern die Linkliste für Screenreader
- **Schweregrad:** Low
- **Status:** Deferred (Entscheidung des Nutzers 2026-12-18: belassen, Klickverhalten bleibt wie bestätigt; entsteht durch den Fix von BUG-9)
- **Class:** Reine Maus-Links (`tabindex="-1"`) bleiben im Zugriffsbaum und vervielfachen die Linkliste mit Namen, die nur in der Tabelle verständlich sind
- **Control / AC:** AC-1 (Liste), WCAG 2.4.4 (Stufe A bleibt erfüllt, weil der Zweck im Tabellenkontext erkennbar ist)
- **Sweep:** `grep -rn "<ZeilenLink" src --include='*.tsx' | grep -v "\.test\."` → 3 Treffer (`kunden-liste.tsx:81,86,89`)
- **Schritte:** Liste mit Kunden öffnen, VoiceOver-Rotor öffnen, Liste „Links“ ansehen. Erwartet: ein Link je Kunde. Nach der Probe: vier Links je Zeile zum selben Ziel, Namen wie „Unternehmen“ (zweimal), „Keine“ oder „Gültig“ stehen in der Liste. Mit einem echten Screenreader nicht geprüft.
- **Hinweis für die Behebung:** Ein Klick auf die Zeile ohne Links in den Zellen (die Zeile führt per Klick zum Kunden, nur der Name bleibt Link) hielte den Zugriffsbaum schlank, ändert aber das Klickverhalten, das der Nutzer in Safari und auf dem iPhone bestätigt hat; daher erst mit dem Nutzer abstimmen.

#### BUG-14: Meldung „Dieser Kunde existiert nicht mehr“ verschwindet auch nach dem Fix von BUG-1, wenn der Kunde während der Prüfung gelöscht wird
- **Schweregrad:** Low
- **Status:** Closed (Nachprüfung 2026-12-18, Fix `3e27680`)
- **Class:** Eine Server-Aktion revalidiert die aktuelle Seite auch dann, wenn ihre Ressource fehlt; das Neu-Rendern ersetzt die Seite durch `notFound()` und nimmt die Meldung des Clients weg
- **Control / AC:** EC-3
- **Sweep:** `grep -rn "revalidatePath(" src --include=*.ts | grep -v "\.test\."` — 7 Treffer; betroffen `kunden.actions.ts:151-152` nach `kunde_fehlt`, die übrigen revalidieren erst nach Erfolg oder auf Seiten ohne `notFound()`
- **Schritte (abgeleitet, nicht im Browser gesehen):** Kunde A öffnen, „Erneut prüfen“, während VIES antwortet (bis 10 s) Kunde A in einem zweiten Tab löschen. Erwartet: „Dieser Kunde existiert nicht mehr.“ Tatsächlich: „Seite nicht gefunden“. Gespeichert wird nichts. Der Test `ustidnr-karte.test.tsx:111` mockt die Aktion und sieht es nicht.
- **Hinweis für die Behebung:** In `ustIdnrPruefen` bei `kunde_fehlt` nicht revalidieren.

#### BUG-15: Supabase-Fehler beim Speichern der Prüfung wird zweimal protokolliert
- **Schweregrad:** Low
- **Status:** Closed (Nachprüfung 2026-12-18, Fix `3e27680`)
- **Class:** Ein Sammel-Protokoll erkennt bereits protokollierte Fehler der Datenschicht nicht und protokolliert doppelt
- **Control / AC:** `design.md:123-124` („protokolliert einmal“)
- **Sweep:** `grep -rn "console.error" src --include=*.ts | grep -v "\.test\."` — 4 Treffer; doppelt nur das Paar `kunden.data.ts:30` und `kunden.actions.ts:99`
- **Schritte (abgeleitet):** `pruefungSpeichern` scheitert mit Status unter 500: `ablehnen` protokolliert mit Code und Status und wirft ein schlichtes `Error`, `pruefungNachSpeichern` protokolliert es erneut als „Error“. Harmlos, keine Daten.

#### BUG-16: Nach dem Speichern führt das Formular auf einen Kunden, der während der Prüfung gelöscht wurde
- **Schweregrad:** Low
- **Status:** Closed (Nachprüfung 2026-12-18 für das Anlegen, Fix `1ef44b1`; Rest beim Ändern als BUG-17)
- **Class:** Das Formular behandelt `kunde_fehlt` aus der Prüfung nach dem Speichern als vollen Erfolg und navigiert auf eine Ressource, die es nicht mehr gibt
- **Control / AC:** EC-3
- **Sweep:** `grep -c "kunde_fehlt" src/features/kunden/kunden-formular.tsx` → 0 (keine Behandlung); dazu `grep -n 'revalidatePath(`/kunden/${id}`)' src/features/kunden/kunden.actions.ts` → 2 Treffer (`:138`, `:155`), nur `:138` ohne Schutz vor `kunde_fehlt`
- **Schritte (abgeleitet, nicht provoziert):** 1. Unternehmen bearbeiten (oder anlegen), USt-IdNr. ändern, speichern. 2. Während VIES antwortet (bis 10 s), den Kunden in einem zweiten Tab löschen. 3. Erwartet: „Dieser Kunde existiert nicht mehr.“ 4. Tatsächlich: „Kunde gespeichert.“ und Wechsel auf `/kunden/<id>` → „Seite nicht gefunden“ (`kunden.actions.ts:135-138`, `kunden-formular.tsx:55-59`). Gespeichert wird nichts, die Garantie hält.
- **Herkunft:** Älter als die letzten Fixes; stand bisher nur unter „Außerdem bemerkt“.

#### BUG-17: Beim Ändern verschwindet die Meldung „Dieser Kunde existiert nicht mehr“ trotz Fix von BUG-16
- **Schweregrad:** Low
- **Status:** Closed (Nachprüfung 2026-12-19, Fix `72cd686`; im Browser der App NOT VERIFIED)
- **Class:** Eine Server-Aktion ruft im Zweig „Ressource fehlt“ noch irgendein `revalidatePath` auf; Next lädt dann die aktuelle Seite neu (pfadunabhängig), und deren `notFound()` ersetzt die Meldung des Clients. Gleiche Fehlerart wie BUG-14, nur mit falscher Annahme über die Pfadbindung
- **Control / AC:** EC-3, `design.md:282-286`
- **Sweep:** `grep -rn "revalidatePath(" src --include='*.ts' | grep -v "\.test\."` — 7 Treffer; betroffen nur `kunden.actions.ts:137` (läuft bei `kunde_fehlt` in `kundeAendern`, offene Seite `bearbeiten/page.tsx:15` mit `notFound()`); nicht betroffen `:115`, `:139`, `:155-156`, `:171`, `firmendaten.actions.ts:31`
- **Schritte (abgeleitet, in einer Test-App mit Next 16.5.3 nachgestellt, nicht in der App im Browser):** 1. Unternehmen bearbeiten, USt-IdNr. ändern, speichern. 2. Während VIES antwortet, den Kunden im zweiten Tab löschen. 3. Erwartet: „Dieser Kunde existiert nicht mehr.“ Tatsächlich: „Seite nicht gefunden“. Gespeichert wird nichts.
- **Hinweis für die Behebung:** Bei `kunde_fehlt` gar nicht revalidieren (auch `/kunden` nicht) und den Test streng auf `not.toHaveBeenCalled()` stellen wie bei BUG-14; den Test für `setKundeFehlt(false)` ergänzen.

#### BUG-18: „Erneut versuchen“ bei einem Kunden, der nicht mehr existiert
- **Schweregrad:** Low
- **Status:** Closed (Nachprüfung 2026-12-19, Fix `72cd686`; Sweep behält `kunden-formular.tsx:75` als begründete Ausnahme)
- **Class:** Eine endgültige, erwartete Ablehnung wird wie ein vorübergehender Dienstfehler mit „Erneut versuchen“ angezeigt
- **Control / AC:** EC-3
- **Sweep:** `grep -rn "setDienstfehler(ergebnis.meldung)" src --include='*.tsx' | grep -v "\.test\."` — 2 Treffer; betroffen `kunden-formular.tsx:72`, nicht `firmendaten-formular.tsx:53`
- **Schritte (aus dem Code abgeleitet):** Änderungsformular öffnen, Kunden im zweiten Tab löschen, absenden: `kunde_nicht_gefunden` (`kunden.actions.ts:124/132`) landet im Alert mit Knopf „Erneut versuchen“ (`kunden-formular.tsx:202-211`); ein neuer Versuch kann nicht gelingen.

#### Außerdem bemerkt (keine Fehler, nicht verifiziert)
- Kundenart fehlt in einer von Hand gebauten Anfrage → englische Zod-Meldung („Invalid option …“); über die Oberfläche nicht erreichbar (`kunden.schema.ts:11`).
- Ein NUL-Zeichen in einem Textfeld löst vermutlich einen 400-Fehler der Datenbank aus und zeigt irreführend „Dienst nicht erreichbar“ (`kunden.data.ts:32`). Nicht zur Laufzeit geprüft.
- Der Browser-Tab der Detailseite zeigt immer „Kunde · Calculum“, nicht den Namen (`[id]/page.tsx:17`).
- Die Liste lädt alle Prüfungen aller Kunden mit (`kunden.data.ts:43`); wächst ohne Grenze, im Design als Annahme vermerkt.
- Die Kunden-Abfragen filtern nicht zusätzlich nach `konto_id`, nur Row Level Security schützt (`firmendaten.data.ts:24,36` filtert doppelt). Nach SEC-03 zulässig, aber uneinheitlich.
- Bei `nicht_abgeschlossen` verbraucht die Prüfung einen Platz im Drosselungszähler (`ustidnr-drosselung.ts:20`), obwohl kein Verlaufseintrag entsteht. Kosmetisch.
- Beim Ändern eines Unternehmens mit unveränderter USt-IdNr. zeigt der Knopf „Speichere und prüfe …“, obwohl keine Prüfung läuft (`kunden-formular.tsx:46` berücksichtigt `pruefungNoetig` nicht, `kunden.actions.ts:134`). Widerspricht dem Wortlaut von AC-17 nicht, ist aber leicht irreführend. Kosmetisch.
- Erneuert der Supabase-Client in `ustIdnrPruefen` das Sitzungs-Cookie (`src/lib/supabase/server.ts:20-22`), rendert Next die Seite trotz fehlendem `revalidatePath` neu; dann verschwände die EC-3-Meldung wieder. Normalerweise erneuert `proxy.ts` die Sitzung vorher. Nur theoretisch, nicht geprüft.
- `tasks.md:28` (T10) nennt noch den alten Knopftext „Prüfe …“; nur Bauplan-Historie.
- `features/INDEX.md`, Abschnitt „Deployments“, enthält noch die Vorlagenzeile `v1.0.0 · 2026-01-31 · https://app.example.com · PROJ-1, PROJ-2`, obwohl beide Features nur „Approved“ sind. `/security-check` und `/audit` lesen diese Zeile.

## Zusammenfassung
- **Akzeptanzkriterien:** 25/26 belegt (AC-3, AC-4, AC-6, AC-8, AC-12, AC-13, AC-15 und AC-16 zusätzlich vom Nutzer bestätigt), AC-14 nicht prüfbar (erst mit PROJ-4).
- **Randfälle:** 9/10 belegt (EC-7 vom Nutzer bestätigt), EC-3 bei „Erneut prüfen“ und beim Anlegen belegt, auch beim Ändern (BUG-17 geschlossen, aus Code und Test belegt, Laufzeit NOT VERIFIED).
- **Gefundene Fehler gesamt:** 18 (0 kritisch, 1 hoch, 3 mittel, 14 niedrig). **Geschlossen:** BUG-1, BUG-2, BUG-3, BUG-4, BUG-5, BUG-7, BUG-8, BUG-9, BUG-10, BUG-11, BUG-12, BUG-14, BUG-15, BUG-16, BUG-17, BUG-18. **Open:** keiner. **Deferred:** BUG-6 und BUG-13 (Entscheidung des Nutzers: belassen; beide Low).
- **Sicherheit** (letzter Lauf, 2026-12-19): 6 Prüfungen belegt (davon 1 entfällt), Rest NOT VERIFIED — prototype; keine Geheimnisse, keine Daten in URLs, keine Änderung an Zugriff oder Datenschicht, keine Aufzählung fremder Kunden-IDs (aus dem Code abgeleitet). Für den Gesamtumfang gilt der Abschnitt „Sicherheitsprüfung“ weiter oben (AC-23 und AC-26 zur Laufzeit bleiben NOT VERIFIED).
- **Regression:** keine gefunden (Suite 236 grün, Typprüfung, Lint und Struktur Exit 0, Abgemeldet-Weiterleitungen unverändert; Produktions-Build in der Nachprüfung vom 2026-12-19 nicht erneut gelaufen, der Diff berührt keine Build-Konfiguration).
- **Produktionsreif:** **JA** (Qualitätsstufe `prototype`): Kein Critical, kein High, kein Open-Fehler; die Laufzeit-Kriterien wurden vom Nutzer auf Mac/Safari und iPhone durchgespielt. **Nicht geprüft bleiben** (ausdrücklich, nicht still bestanden): AC-14 (erst mit PROJ-4), AC-23 und AC-26 zur Laufzeit mit zwei Konten, Breiten 375/768/1440 px einzeln, echtes Vorlesen mit VoiceOver, die elfte VIES-Prüfung in einer echten Sitzung und eine abgelaufene Sitzung (EC-6).
- **Empfehlung:** `/e2e-tests` für den Kernablauf (Kunde anlegen, prüfen, löschen) ist optional. BUG-6 und BUG-13 bleiben nach Entscheidung des Nutzers unverändert. Für die Abgabe laut `docs/Vorgabe.md` ist kein Deployment nötig.
