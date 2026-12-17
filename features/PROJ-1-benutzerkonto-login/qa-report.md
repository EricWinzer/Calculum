# QA-Testergebnisse: PROJ-1 Benutzerkonto & Login

**Getestet:** 2026-12-17
**App-URL:** http://localhost:3000 (Entwicklungsserver) und Supabase direkt
**Tester:** QA Engineer (KI): zwei unabhängige Prüfläufe (Akzeptanz mit Regression, Sicherheit), die den Build nicht kannten; Zusammenführung durch die Hauptsitzung
**Umfang:** vollständig (erster Lauf)
**Qualitätsstufe:** `prototype` – der Sicherheitsteil ist darauf begrenzt
**Stand:** Manuelle Browsertests 1–11 am 2026-12-17 vom Nutzer als bestanden gemeldet (Browser nicht genannt).

> Legende: `[x]` in diesem Lauf geprüft (mit Beleg) · `[ ] BUG` als fehlerhaft belegt · `[!] NOT VERIFIED` in diesem Lauf nicht prüfbar (mit Grund)

## Akzeptanzkriterien

#### AC-1: Registrierung meldet an und legt leere Firmendaten an
- [x] Konto entsteht, dazu genau eine Firmendaten-Zeile – Nutzer: „Login funktioniert, User angelegt“; SQL-Zählung: 1 Konto, 1 Zeile, 0 Konten ohne Zeile
- [x] Direkt nach der Registrierung im geschützten Bereich mit leeren Firmendaten – Schritt 4, vom Nutzer im Browser auf localhost:3000 bestätigt am 2026-12-17; `konto.actions.ts:71`, Migration Zeilen 61–78

#### AC-2: Passwort unter 10 Zeichen
- [x] Kein Konto, Mindestlänge wird genannt – Aufruf der Action `registrieren` mit 9 Zeichen ergab `eingabe_ungueltig` mit „mindestens 10 Zeichen“, ohne Aufruf bei Supabase
- [!] NOT VERIFIED – Mindestlänge in Supabase selbst: Die CAPTCHA-Prüfung kommt dort zuerst. Einstellung: Supabase → Authentication → Sign In / Providers → Email → Minimum password length = 10 (Aufgabe U5 ist abgehakt)

#### AC-3: Bereits registrierte E-Mail
- [x] „Registrierung nicht möglich“ mit Link – Schritt 3, vom Nutzer im Browser auf localhost:3000 bestätigt am 2026-12-17; Test `konto.actions.test.ts:60`

#### AC-4: Anmeldung mit richtigen Daten
- [x] Gelangt in den geschützten Bereich – vom Nutzer im Browser bestätigt am 2026-12-17 („Login funktioniert“)

#### AC-5: Gleiche Meldung bei unbekannter Adresse und falschem Passwort
- [x] Beide Male dieselbe Meldung – Schritt 10, vom Nutzer im Browser auf localhost:3000 bestätigt am 2026-12-17; Test `konto.actions.test.ts:82`

#### AC-6: Sperre nach 5 Fehlversuchen
- [x] Die Sperre wird mit Wartezeit gemeldet – vom Nutzer im Browser gesehen: „Zu viele Fehlversuche. Erneuter Versuch in 15 Minuten möglich.“
- [x] Gleichzeitige Versuche zählen mit – 8 parallele Aufrufe: 5 gingen an Supabase, 3 wurden als `gesperrt` abgewiesen
- [x] Auch das richtige Passwort wird während der Sperre abgelehnt – Schritt 11, vom Nutzer im Browser auf localhost:3000 bestätigt am 2026-12-17; `konto.actions.ts:81-82`
- Hinweis: Der Knopf „Anmelden“ bleibt während der Sperre aktiv. Spec und Design verlangen nichts anderes, deshalb kein Fehler.

#### AC-7: Ohne gültiges CAPTCHA abgelehnt
- [x] Direkt bei Supabase (Registrierung und Anmeldung, ohne und mit falschem Token): HTTP 400 `captcha_failed`
- [x] Über die App: `captcha_ungueltig`

#### AC-8: Geschützte Adressen ohne Anmeldung
- [x] `/`, `/firmendaten`, unbekannte Pfade und ein gefälschtes Sitzungs-Cookie: 307 auf `/anmelden` ohne geschützte Inhalte – `curl -i`; `proxy.ts:13-14`; Test `proxy.test.ts`

#### AC-9: Angemeldet auf Anmelde- oder Registrierseite
- [x] Weiterleitung in den geschützten Bereich – Schritt 7, vom Nutzer im Browser auf localhost:3000 bestätigt am 2026-12-17; Test `proxy.test.ts`

#### AC-10: Abmelden
- [x] Nach dem Abmelden nur noch die Anmeldeseite – Schritt 1, vom Nutzer im Browser auf localhost:3000 bestätigt am 2026-12-17; Test `konto.actions.test.ts:119`

#### AC-11: Firmendaten speichern
- [x] Gespeichert, bestätigt und nach dem Neuladen angezeigt – Schritt 6, vom Nutzer im Browser auf localhost:3000 bestätigt am 2026-12-17

#### AC-12: Ungültige Eingaben
- [x] Nichts gespeichert, Felder markiert, Eingaben bleiben – Schritt 5, vom Nutzer im Browser auf localhost:3000 bestätigt am 2026-12-17; USt-IdNr.-Aufbau durch `firmendaten.schema.test.ts`

#### AC-13: Fehlende Pflichtangaben werden genannt
- [x] Fehlende Angaben werden genannt – Schritt 4, vom Nutzer im Browser auf localhost:3000 bestätigt am 2026-12-17; Test `firmendaten.rules.test.ts:4`

#### AC-14: Kein Zugriff auf fremde Daten
- [x] Unangemeldet direkt bei Supabase: GET, HEAD, PATCH, POST, DELETE → 401 `permission denied`
- [x] Konto B gegen Konto A in der Datenbank (SQL-Probe der Hauptsitzung, vollständig zurückgerollt): B liest 0, ändert 0, `konto_id` ändern, Anlegen und Löschen abgelehnt, A unverändert; anonym Lesen und Ändern abgelehnt
- [x] Über die App: Speichern ohne Anmeldung leitet auf `/anmelden`, nichts wird geschrieben

## Randfälle

#### EC-1: Doppeltes Absenden
- [x] Doppelklick ergibt ein Konto ohne Fehler – Schritt 4, vom Nutzer im Browser auf localhost:3000 bestätigt am 2026-12-17; `zugangs-formular.tsx:65,116`

#### EC-2: Groß-/Kleinschreibung und Leerzeichen
- [x] Für die Sperre: verschiedene Schreibweisen zählen zusammen – 6 parallele Aufrufe, der sechste `gesperrt`
- [x] Für das Konto: die Adresse in Großbuchstaben gilt als vergeben – Schritt 3, vom Nutzer im Browser auf localhost:3000 bestätigt am 2026-12-17; `konto.schema.ts:3-7`

#### EC-3: Supabase nicht erreichbar
- [!] NOT VERIFIED zur Laufzeit – Ausfall nicht herstellbar, ohne den Server umzubauen. Code: `sitzung.ts`, Tests `sitzung.test.ts`, `konto.actions.test.ts:69`, `firmendaten.actions.test.ts:59`

#### EC-4: CAPTCHA lädt nicht oder ist abgelaufen
- [!] NOT VERIFIED – reines Browserverhalten. Code: `turnstile-feld.tsx:26-30, 68-91`

#### EC-5: Sitzung abgelaufen beim Speichern
- [x] Mit gefälschtem, abgelaufenem Cookie: Weiterleitung auf `/anmelden`, nichts gespeichert; `firmendaten.actions.ts:19`
- [x] Mit echter Sitzung in zwei Tabs: Anmeldeseite, nichts gespeichert – Schritt 9, vom Nutzer im Browser auf localhost:3000 bestätigt am 2026-12-17

#### EC-6: Zwei Tabs
- [x] Der zuletzt gespeicherte Stand gilt – Schritt 8, vom Nutzer im Browser auf localhost:3000 bestätigt am 2026-12-17; `firmendaten.data.ts:33-38`

#### EC-7: IBAN mit Leerzeichen und Kleinbuchstaben
- [x] Wird angenommen und vereinheitlicht – Test `firmendaten.schema.test.ts:27`
- [x] Speichern und Anzeige im Browser – Schritt 6, vom Nutzer im Browser auf localhost:3000 bestätigt am 2026-12-17

## Sicherheit

- [x] Keine Secrets im Client-Bundle (SEC-01) – `.next/static` und ausgelieferte Chunks durchsucht: 0 Treffer; der Turnstile-Wert hat die Form eines Site Keys
- [x] Keine Secrets in der Git-Historie (SEC-01) – `git log --all -p`: 0 Treffer; nur `.env.local.example` mit Platzhaltern
- [x] Zugangsdaten nie in der URL (SEC-05) – beide Formulare `method="post"`, Knopf ohne CAPTCHA-Token gesperrt; `zugangs-formular.tsx:69`
- [ ] BUG: Zugangsdaten stehen im Klartext im Server-Log (BUG-1)
- [x] Brute Force, Sperre in der App – greift (siehe AC-6); Schwächen: BUG-2, BUG-3
- [!] NOT VERIFIED – Sperre je Konto bei direkten Aufrufen an Supabase: genehmigte Ausnahme SEC-04 in `design.md`; dort schützen CAPTCHA (geprüft) und die Grenze je IP (nicht geprüft)
- [x] Gleiche Meldung bei unbekannter Adresse und falschem Passwort – Schritt 10, vom Nutzer im Browser auf localhost:3000 bestätigt am 2026-12-17
- [!] NOT VERIFIED – gleiche Antwortzeit in beiden Fällen
- [!] NOT VERIFIED – Grenzen je IP: Supabase → Authentication → Rate Limits
- [!] NOT VERIFIED (`prototype`) – Umgehen der Anmeldung, Zugriff zwischen Konten als Angriff, XSS/SQL-Injection, Drosselung gewöhnlicher Endpunkte, sensible Daten in Antworten

## Regression und Tests

- [x] Testsuite: 9 Dateien, 57 Tests bestanden, 0 fehlgeschlagen (`npm test`, vor den Prüfläufen)
- [x] Produktions-Build erfolgreich (`npm run build`)
- Kein Feature hat den Status „Deployed“, deshalb gibt es keine Nachbarn zu prüfen.
- Neue Unit-Tests aus diesem Lauf: `konto.rules.test.ts`, `sitzung.test.ts`, `proxy.test.ts` – 9 Tests grün; Rotprobe je Datei durchgeführt (alle 9 mindestens einmal rot); Lint und Typprüfung ohne Fehler

## E2E-Tests

- Status: **nicht ausgeführt** (`/e2e-tests` für die kritischen Abläufe)

## In diesem Lauf nicht geprüft

- [!] EC-3 (Ausfall von Supabase) und EC-4 (abgelaufenes CAPTCHA) im Browser, dazu die übrigen oben mit `[!]` markierten Punkte
- [!] Darstellung in weiteren Browsern, 375 / 768 / 1440 px, Browserkonsole
- [!] Logging im Produktions-Server (`next start`) – nur am Code geprüft
- [!] U7 `[user go-live]`: Hostname der NAS in Turnstile – erledigt und prüft `/deploy`

## Gefundene Fehler

#### BUG-1: E-Mail und Passwort stehen im Klartext im Server-Log
- **Severity:** High
- **Status:** Open
- **Class:** Framework-Protokollierung gibt Argumente von Server Actions mit Zugangsdaten oder persönlichen Daten aus
- **Control / AC:** SEC-05, SEC-01; widerspricht `design.md` → Fehlerarten („nie mit E-Mail, Passwort oder Token“)
- **Sweep:** `grep -L "serverFunctions: false" next.config.ts` – 1 Treffer (Einstellung fehlt)
- **Schritte:**
  1. `npm run dev` starten
  2. Unter `/anmelden` oder `/registrieren` das Formular abschicken
  3. Erwartet: Das Log enthält weder E-Mail noch Passwort
  4. Tatsächlich: Eine Zeile wie `ƒ anmelden({"email":…,"passwort":…})` im Terminal. Next.js protokolliert im Entwicklungsmodus alle Argumente (`logging.serverFunctions`, Standard `true`). Betrifft auch `firmendatenSpeichern` (IBAN, Anschrift).

#### BUG-2: Fremde können eine Adresse ohne gültiges CAPTCHA kurzzeitig sperren
- **Severity:** Medium
- **Status:** Open
- **Class:** Anfragen zählen in die Sperre je Konto, bevor die Bot-Prüfung bestanden ist
- **Control / AC:** SEC-04, AC-6
- **Sweep:** `grep -n "versuchBeginnen(" src/features/konto/konto.actions.ts` – 1 Treffer
- **Schritte:**
  1. Dauerhaft 5 gleichzeitige Anmeldungen mit ungültigem Token für die Adresse eines Opfers senden
  2. Erwartet: Das Opfer kann sich anmelden
  3. Tatsächlich: Solange die 5 Versuche offen sind, erhält das Opfer „gesperrt … 15 Minuten“; die Angabe ist falsch, die Adresse ist kurz darauf wieder frei. Belegt: 3 von 8 parallelen Anfragen wurden `gesperrt`; der Dauerangriff wurde nicht ausgeführt.

#### BUG-3: Sperre je IP-Adresse lässt sich mit `X-Forwarded-For` umgehen
- **Severity:** Medium
- **Status:** Open
- **Class:** Sicherheitsentscheidung auf Basis einer vom Client bestimmbaren Kopfzeile
- **Control / AC:** SEC-04
- **Sweep:** `grep -rn "x-forwarded-for" src --exclude='*.test.ts'` – 1 Treffer
- **Schritte:**
  1. Anmeldeversuche mit wechselnder Kopfzeile `X-Forwarded-For` senden
  2. Erwartet: Nach 20 Fehlversuchen derselben Quelle wird abgelehnt
  3. Tatsächlich: Jede erfundene Adresse zählt als neue Quelle. Nur am Code belegt (`konto.actions.ts:78-79`).
- Hinweis: `design.md` nennt diesen Nachteil bereits; CAPTCHA und die Sperre je E-Mail gelten trotzdem. Ohne vorgeschalteten Proxy gibt es keine verlässliche Client-Adresse.

#### BUG-4: Registrierung hat keine eigene Drosselung
- **Severity:** Low
- **Status:** Deferred
- **Class:** Endpunkt mit Zugangsdaten ohne eigenen Schutz je Quelle
- **Control / AC:** SEC-04
- **Sweep:** `grep -n "versuchBeginnen(" src/features/konto/konto.actions.ts` – 1 Treffer (nur `anmelden`)
- **Schritte:** `registrieren` zählt keine Versuche. Schutz bieten CAPTCHA (geprüft) und die Supabase-Grenze je IP (nicht geprüft).

#### BUG-5: Anmeldung wendet die Passwortregel der Registrierung an
- **Severity:** Low
- **Status:** Deferred
- **Class:** Regeln für neue Zugangsdaten gelten auch beim Prüfen vorhandener
- **Control / AC:** AC-4
- **Sweep:** `grep -n "pruefen(eingabe)" src/features/konto/konto.actions.ts` – 2 Treffer (Zeile 75 ist `anmelden`)
- **Schritte:**
  1. Unter `/anmelden` ein Passwort mit weniger als 10 Zeichen eingeben
  2. Erwartet: „E-Mail-Adresse oder Passwort ist falsch.“
  3. Tatsächlich: „Das Passwort braucht mindestens 10 Zeichen.“; ein vom Entwickler gesetztes kürzeres Passwort wäre nicht nutzbar.

## Beobachtungen ohne Fehlerstatus

- Ungeprüft: Die App begrenzt Passwörter auf 72 Zeichen, Supabase vermutlich auf 72 Byte. Ein langes Passwort mit Umlauten könnte als „Registrierung nicht möglich.“ erscheinen.
- Supabase `/recover` und `/otp` sind aktiv, obwohl nicht genutzt; beide verlangen ein CAPTCHA.
- Die Antwort enthält `X-Powered-By: Next.js`. HSTS fehlt bewusst bis zum go-live.
- Der Hinweis nennt „Straße“, das Feld heißt „Straße und Hausnummer“.
- AC-3 verrät, dass eine Adresse vergeben ist: in der Spec bewusst so entschieden.
- `features/INDEX.md` → Deployments enthält noch die Beispielzeile aus der Vorlage.

## Zusammenfassung

- **Akzeptanzkriterien:** 14 von 14 bestanden, 0 nicht erfüllt
- **Fehler:** 5 (0 critical, 1 high, 2 medium, 2 low) – Open: 3, Deferred: 2
- **Sicherheit:** 5 Prüfungen bestanden, 1 fehlgeschlagen (BUG-1), 4 Punkte NOT VERIFIED (Sperre bei Direktaufrufen, Antwortzeit, Grenzen je IP, `prototype`-Prüfungen)
- **Produktionsreif:** NEIN
- **Empfehlung:** BUG-1 bis BUG-3 mit `/build PROJ-1` beheben, dann erneut `/qa`
