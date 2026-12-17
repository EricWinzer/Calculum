# QA-Testergebnisse: PROJ-1 Benutzerkonto & Login

**Getestet:** 2026-12-17 (zweiter Lauf, Nachprüfung)
**App-URL:** http://localhost:3000 (Entwicklungsserver) und Supabase direkt
**Tester:** QA Engineer (KI): zwei unabhängige Prüfläufe (Akzeptanz mit Regression, Sicherheit), die den Build nicht kannten; Zusammenführung durch die Hauptsitzung
**Umfang:** Nachprüfung – `git diff --stat 663a422..HEAD`, geänderte produktive Dateien:
- `next.config.ts` (Protokollierung der Server Actions abgeschaltet)
- `src/features/konto/anmeldesperre.ts` (Versuche je Adresse nacheinander)
- `src/features/konto/konto.actions.ts` (IP-Adresse, Ablauf der Anmeldung)

**Qualitätsstufe:** `prototype` – der Sicherheitsteil ist darauf begrenzt
**Stand:** Manuelle Schritte 1–4 zur Anmeldung nach der Änderung am 2026-12-17 vom Nutzer als bestanden gemeldet (Browser nicht genannt).

> Legende: `[x]` in diesem Lauf geprüft (mit Beleg) · `[ ] BUG` als fehlerhaft belegt · `[!] NOT VERIFIED` in diesem Lauf nicht prüfbar (mit Grund) · `↷` aus dem ersten Lauf übernommen, nicht erneut geprüft (der Diff berührt die Stelle nicht)

## Akzeptanzkriterien

#### AC-1: Registrierung meldet an und legt leere Firmendaten an
- [x] Neue Adresse registriert, leere Firmendaten – Schritt 1, vom Nutzer im Browser auf localhost:3000 bestätigt am 2026-12-17; Supabase-Log: `signup` 200

#### AC-2: Passwort unter 10 Zeichen
- [x] Kein Konto, Mindestlänge wird genannt – Aufruf von `registrieren` mit 9 Zeichen: `eingabe_ungueltig` mit „mindestens 10 Zeichen“, ohne Aufruf bei Supabase
- [!] NOT VERIFIED – Mindestlänge in Supabase selbst: Supabase → Authentication → Sign In / Providers → Email → Minimum password length = 10

#### AC-3: Bereits registrierte E-Mail
- ↷ bestanden – unverändert seit 2026-12-17, nicht erneut geprüft. In Schritt 2 wurde statt der Registrierung das Anmeldeformular abgeschickt (Supabase-Log: danach kein `signup`), die Meldung „E-Mail-Adresse oder Passwort ist falsch.“ ist dort richtig.

#### AC-4: Anmeldung mit richtigen Daten
- [x] Anmeldung klappt – Schritt 3, vom Nutzer im Browser auf localhost:3000 bestätigt am 2026-12-17; Supabase-Log: `token` 200

#### AC-5: Gleiche Meldung bei unbekannter Adresse und falschem Passwort
- [x] Falsches Passwort ergibt „E-Mail-Adresse oder Passwort ist falsch.“ – Schritt 3, vom Nutzer im Browser auf localhost:3000 bestätigt am 2026-12-17
- ↷ unbekannte Adresse ergibt dieselbe Meldung – Stand aus dem ersten Lauf; `konto.actions.ts:102-104`

#### AC-6: Sperre nach 5 Fehlversuchen
- [x] Von 20 gleichzeitigen Fehlversuchen werden höchstens 5 geprüft – `anmeldesperre.ts:59-76`, Tests `anmeldesperre.test.ts`, `konto.actions.test.ts:95-96`
- [x] Nach 5 Fehlversuchen wird auch das richtige Passwort abgelehnt, mit Wartezeit – Schritt 4, vom Nutzer im Browser auf localhost:3000 bestätigt am 2026-12-17; Supabase-Log: genau 5 `token` 400, der sechste Versuch erreichte Supabase nicht
- [ ] BUG: Ohne gültiges CAPTCHA lassen sich Anmeldungen weiterhin von außen blockieren (BUG-2)

#### AC-7: Ohne gültiges CAPTCHA abgelehnt
- [x] Über die App: ungültiges und leeres Token ergeben `captcha_ungueltig`
- ↷ Direktaufrufe bei Supabase – unverändert seit 2026-12-17

#### AC-8: Geschützte Adressen ohne Anmeldung
- [x] `/` und `/firmendaten`: 307 auf `/anmelden` – `curl -i`

#### AC-9 bis AC-13: Weiterleitung, Abmelden, Firmendaten
- ↷ bestanden – unverändert seit 2026-12-17, nicht erneut geprüft (Proxy, Formulare und Firmendaten nicht geändert)

#### AC-14: Kein Zugriff auf fremde Daten
- ↷ bestanden – unverändert seit 2026-12-17, nicht erneut geprüft (keine Änderung an Migrationen)

## Randfälle

- **EC-1, EC-4 bis EC-7:** ↷ Stand aus dem ersten Lauf, nicht erneut geprüft. EC-4 war und bleibt NOT VERIFIED.
- **EC-2:** [x] Verschiedene Schreibweisen laufen in dieselbe Warteschlange und zählen zusammen – 6 parallele Aufrufe, `anmeldesperre.ts:55`, Test grün
- **EC-3:** [!] NOT VERIFIED zur Laufzeit – Ausfall nicht herstellbar. Code: `sitzung.ts:6-11`. Neu: Wartende Versuche derselben Adresse addieren ihre Wartezeit (je bis 10 s).

## Sicherheit

- [x] Keine Secrets im Client-Bundle (SEC-01) – `grep` über `.next/static` nach dem neuen Build: 0 Dateien
- [x] Keine Secrets in der Git-Historie (SEC-01) – `git log -p 663a422..HEAD` und `git log --all -p`: 0 Treffer
- [x] Zugangsdaten nie in der URL (SEC-05) – `<form method="post">` im ausgelieferten HTML
- [x] Keine Zugangsdaten im Server-Log (SEC-05) – nach den Aufrufen beider Prüfläufe 0 Treffer in über 100 Log-Zeilen (BUG-1 behoben)
- [ ] BUG: Fremde können Anmeldungen ohne gültiges CAPTCHA blockieren (BUG-2)
- [!] NOT VERIFIED – Sperre je IP hinter einem Proxy (go-live, U8); ohne Proxy gilt die genehmigte Ausnahme SEC-04 in `design.md`
- [!] NOT VERIFIED – Sperre je Konto bei direkten Aufrufen an Supabase: genehmigte Ausnahme SEC-04
- [!] NOT VERIFIED – gleiche Antwortzeit bei unbekannter Adresse und falschem Passwort; Grenzen je IP bei Supabase (Authentication → Rate Limits)
- [!] NOT VERIFIED (`prototype`) – Umgehen der Anmeldung, Zugriff zwischen Konten als Angriff, XSS/SQL-Injection, Drosselung gewöhnlicher Endpunkte, sensible Daten in Antworten

## Regression und Tests

- [x] Testsuite: 13 Dateien, 71 Tests bestanden, 0 fehlgeschlagen (`npm test`, vor den Prüfläufen)
- [x] Produktions-Build erfolgreich
- [x] Sicherheits-Kopfzeilen nach der Änderung an `next.config.ts` weiter vorhanden – `curl -i` auf vier Adressen
- Migrationsprüfung übersprungen – `git diff` zeigt keine Änderung unter `supabase/`
- Kein Feature hat den Status „Deployed“.
- Keine neuen Unit-Tests in diesem Lauf. Lücke: Kein Test deckt die IP-Sperre bei offenen Versuchen ab (gehört zur Behebung von BUG-2).

## E2E-Tests

- Status: **nicht ausgeführt** (`/e2e-tests` für die kritischen Abläufe)

## In diesem Lauf nicht geprüft

- [!] Alle mit `[!]` markierten Punkte und alles mit `↷`
- [!] Darstellung in weiteren Browsern, 375 / 768 / 1440 px, Browserkonsole
- [!] Logging im Produktions-Server (`next start`) und beim Speichern der Firmendaten – nur am Code geprüft
- [!] U7 und U8 `[user go-live]` – erledigt und prüft `/deploy`

## Gefundene Fehler

#### BUG-1: E-Mail und Passwort stehen im Klartext im Server-Log
- **Severity:** High
- **Status:** Fixed (2026-12-17, re-verified)
- **Class:** Framework-Protokollierung gibt Argumente von Server Actions mit Zugangsdaten oder persönlichen Daten aus
- **Control / AC:** SEC-05, SEC-01
- **Sweep:** `grep -L "serverFunctions: false" next.config.ts` – 0 Treffer

#### BUG-2: Fremde können Anmeldungen ohne gültiges CAPTCHA blockieren
- **Severity:** Medium
- **Status:** Open
- **Class:** Anfragen zählen in eine Sperre oder Grenze, bevor die Bot-Prüfung bestanden ist
- **Control / AC:** SEC-04, AC-6
- **Sweep:** `grep -nE "gesperrtBis\(nach(Email|Ip)|GRENZE_WARTEND\)" src/features/konto/anmeldesperre.ts` – 3 Treffer; `nachEmail` ist durch die Warteschlange abgesichert, `nachIp` und `GRENZE_WARTEND` sind es nicht
- **Stand:** Die Sperre je E-Mail-Adresse ist behoben. Zwei Wege bleiben:
  - **a) IP-Zähler:** Er zählt laufende Versuche mit. 30 gleichzeitige Anfragen ohne gültiges CAPTCHA mit derselben Quelle: 20 × `captcha_ungueltig`, 10 × „gesperrt … 15 Minuten“, ohne einen Passwort-Fehlversuch. Die Angabe ist falsch, die Quelle ist kurz darauf wieder frei. Ohne Proxy kann der Angreifer die Quelle des Opfers selbst wählen.
  - **b) Warteschlange:** Ab 20 angestellten Anfragen für eine Adresse kommt „Zu viele Anfragen“. 25 gleichzeitige Anfragen: 5 abgewiesen. Diese Grenze wurde beim Beheben bewusst gewählt und steht in `design.md`; `design.md` sagt aber zugleich, Anfragen ohne CAPTCHA sperrten niemanden mehr aus.
- **Schritte (a):**
  1. 20 gleichzeitige Anmeldungen mit ungültigem Token, verschiedenen Adressen und derselben Quelle senden
  2. Währenddessen meldet sich jemand mit gültigem CAPTCHA von derselben Quelle an
  3. Erwartet: Anmeldung. Tatsächlich: „gesperrt … 15 Minuten“

#### BUG-3: Sperre je IP-Adresse lässt sich mit `X-Forwarded-For` umgehen
- **Severity:** Medium
- **Status:** Fixed (2026-12-17, re-verified) – für den Betrieb hinter einem Proxy. Ohne Proxy bleibt die Lücke; genehmigt als Ausnahme SEC-04 in `design.md`, Aufgabe U8.
- **Class:** Sicherheitsentscheidung auf Basis einer vom Client bestimmbaren Kopfzeile
- **Control / AC:** SEC-04
- **Sweep:** `grep -rn "x-forwarded-for" src --exclude='*.test.ts'` – 1 Treffer, liest den letzten Eintrag

#### BUG-4: Registrierung hat keine eigene Drosselung
- **Severity:** Low
- **Status:** Deferred
- **Class:** Endpunkt mit Zugangsdaten ohne eigenen Schutz je Quelle
- **Control / AC:** SEC-04
- **Sweep:** `grep -n "versuchBeginnen(" src/features/konto/konto.actions.ts` – 1 Treffer (nur `anmelden`)
- **Schritte:** `registrieren` zählt keine Versuche. Schutz bieten CAPTCHA und die Supabase-Grenze je IP.

#### BUG-5: Anmeldung wendet die Passwortregel der Registrierung an
- **Severity:** Low
- **Status:** Deferred
- **Class:** Regeln für neue Zugangsdaten gelten auch beim Prüfen vorhandener
- **Control / AC:** AC-4
- **Sweep:** `grep -n "pruefen(eingabe)" src/features/konto/konto.actions.ts` – 2 Treffer (Zeile 75 ist `anmelden`)
- **Schritte:** Unter `/anmelden` ein Passwort mit 9 Zeichen eingeben → „Das Passwort braucht mindestens 10 Zeichen.“ statt „E-Mail-Adresse oder Passwort ist falsch.“

## Beobachtungen ohne Fehlerstatus

- Für U8: Stehen zwei Stufen vor der App (z. B. Cloudflare-Tunnel und NAS-Proxy), ist der letzte `X-Forwarded-For`-Eintrag die Adresse der vorderen Stufe; alle Nutzer teilen sich dann eine Quelle.
- Ungeprüft: Die App begrenzt Passwörter auf 72 Zeichen, Supabase vermutlich auf 72 Byte.
- Supabase `/recover` und `/otp` sind aktiv, obwohl nicht genutzt; beide verlangen ein CAPTCHA.
- Die Antwort enthält `X-Powered-By: Next.js`. HSTS fehlt bewusst bis zum go-live.
- Der Hinweis nennt „Straße“, das Feld heißt „Straße und Hausnummer“.
- `features/INDEX.md` → Deployments enthält noch die Beispielzeile aus der Vorlage.

## Zusammenfassung

- **Akzeptanzkriterien:** 14 von 14 bestanden (in diesem Lauf geprüft oder unverändert übernommen), 0 nicht erfüllt
- **Fehler:** 5 (0 critical, 1 high, 2 medium, 2 low) – Fixed: 2, Open: 1, Deferred: 2
- **Sicherheit:** 4 Prüfungen bestanden, 1 fehlgeschlagen (BUG-2), 4 Punkte NOT VERIFIED
- **Produktionsreif:** Kein Critical oder High offen; wegen des offenen BUG-2 bleibt der Status „In Review“
- **Empfehlung:** BUG-2 mit `/build PROJ-1` beheben, dann `/qa`; oder BUG-2 zurückstellen
