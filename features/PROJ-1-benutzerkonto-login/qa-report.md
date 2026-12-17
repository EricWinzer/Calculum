# QA-Testergebnisse: PROJ-1 Benutzerkonto & Login

**Getestet:** 2026-12-17 (dritter Lauf, Nachprüfung)
**App-URL:** http://localhost:3000 (Entwicklungsserver)
**Tester:** QA Engineer (KI): drei unabhängige Prüfläufe (Akzeptanz, Sicherheit, Regression), die den Build nicht kannten; Zusammenführung durch die Hauptsitzung, in der auch die Korrektur zu BUG-2 entstanden ist
**Umfang:** Nachprüfung in voller Breite, weil `next.config.ts` alle Routen betrifft – `git diff --stat 4df13c5..HEAD`, geänderte produktive Dateien:
- `src/features/konto/anmeldesperre.ts` (IP-Sperre zählt nur noch Fehlversuche)
- `next.config.ts` (Next.js legt `AGENTS.md` nicht mehr an)

**Qualitätsstufe:** `prototype` – der Sicherheitsteil ist darauf begrenzt

> Legende: `[x]` in diesem Lauf geprüft (mit Beleg) · `[ ] BUG` als fehlerhaft belegt · `[!] NOT VERIFIED` in diesem Lauf nicht prüfbar (mit Grund) · `↷` aus einem früheren Lauf übernommen, nicht erneut geprüft (der Diff berührt die Stelle nicht)

## Akzeptanzkriterien

#### AC-1: Registrierung meldet an und legt leere Firmendaten an
- ↷ bestanden – unverändert seit 2026-12-17 (vom Nutzer im Browser bestätigt), nicht erneut geprüft

#### AC-2: Passwort unter 10 Zeichen
- ↷ bestanden – unverändert seit 2026-12-17, nicht erneut geprüft
- [!] NOT VERIFIED – Mindestlänge in Supabase selbst: Supabase → Authentication → Sign In / Providers → Email → Minimum password length = 10

#### AC-3: Bereits registrierte E-Mail
- ↷ bestanden – unverändert seit 2026-12-17, nicht erneut geprüft

#### AC-4: Anmeldung mit richtigen Daten
- ↷ bestanden – unverändert seit 2026-12-17 (vom Nutzer im Browser bestätigt), nicht erneut geprüft
- [ ] BUG: Während fremder Anfragen für die eigene Adresse scheitert die Anmeldung mit „Zu viele Anfragen“ (BUG-2)

#### AC-5: Gleiche Meldung bei unbekannter Adresse und falschem Passwort
- ↷ bestanden – unverändert seit 2026-12-17, nicht erneut geprüft (`konto.actions.ts:97-104` nicht im Diff)

#### AC-6: Sperre nach 5 Fehlversuchen
- [x] Sechster Versuch wird abgelehnt; von 20 gleichzeitigen Versuchen für eine Adresse werden nur 5 geprüft – `anmeldesperre.test.ts`, `konto.actions.test.ts:89-96`, Einzellauf der Datei 10/10
- ↷ Sperre im Browser nach 5 Fehlversuchen – vom Nutzer am 2026-12-17 bestätigt, vor dieser Änderung; die Sperre je E-Mail-Adresse ist im Diff unverändert
- [!] NOT VERIFIED – zur Laufzeit in diesem Lauf: ohne Browser kein gültiges CAPTCHA-Token
- [ ] BUG: Die zusätzliche Grenze je IP-Adresse lässt sich durch gleichzeitige Anfragen überschreiten (BUG-6)

#### AC-7: Ohne gültiges CAPTCHA abgelehnt
- [x] Über die App: ungültiges und leeres Token ergeben `captcha_ungueltig`, bei Anmeldung und Registrierung – direkte Aufrufe der Server Actions mit `curl`
- ↷ Direktaufrufe bei Supabase – unverändert seit 2026-12-17

#### AC-8: Geschützte Adressen ohne Anmeldung
- [x] `/` und `/firmendaten`: 307 auf `/anmelden` – `curl -i`

#### AC-9 bis AC-13: Weiterleitung, Abmelden, Firmendaten
- ↷ bestanden – unverändert seit 2026-12-17, nicht erneut geprüft (Proxy, Formulare und Firmendaten nicht geändert)

#### AC-14: Kein Zugriff auf fremde Daten
- ↷ bestanden – unverändert seit 2026-12-17, nicht erneut geprüft (keine Änderung an Migrationen)

## Randfälle

- **EC-1, EC-4 bis EC-7:** ↷ Stand aus dem ersten Lauf, nicht erneut geprüft. EC-4 war und bleibt NOT VERIFIED.
- **EC-2:** [x] Vier Schreibweisen derselben Adresse laufen in eine Warteschlange – 28 parallele Aufrufe: 20 × `captcha_ungueltig`, 8 × `zu_viele_anfragen`; `anmeldesperre.ts:55`
- **EC-3:** [!] NOT VERIFIED zur Laufzeit – Ausfall nicht herstellbar

## Sicherheit

- [x] Keine Secrets im Client-Bundle (SEC-01) – Dev-Bundle durchsucht (0 Treffer) und `.next/static` nach neuem Produktions-Build: 0 Dateien
- [x] Keine Secrets in der Git-Historie (SEC-01) – `git log --all -p`: 0 Treffer außer Platzhaltern
- [x] Zugangsdaten nie in der URL (SEC-05) – `<form method="post">` auf `/anmelden` und `/registrieren`; Firmendaten-Formular am Code (`firmendaten-formular.tsx:92`)
- [x] Brute Force ohne gültiges CAPTCHA – 22 Versuche gegen ein erfundenes Konto und ein Passwort gegen 6 Adressen: keiner erreicht die Passwortprüfung
- [x] Keine Zugangsdaten im Server-Log (SEC-05) – über 2000 Aufrufe von `anmelden`, 0 Treffer für Passwörter, Adressen oder Token
- [ ] BUG: Fremde können Anmeldungen ohne gültiges CAPTCHA blockieren (BUG-2)
- [ ] BUG: Grenze je IP-Adresse durch Gleichzeitigkeit umgehbar (BUG-6)
- [ ] BUG: Mit gefälschter Quelle lässt sich eine fremde IP-Adresse sperren (BUG-7)
- [!] NOT VERIFIED – Sperre nach 5 Fehlversuchen zur Laufzeit, gleiche Antwortzeit bei unbekannter Adresse und falschem Passwort: ohne gültiges CAPTCHA nicht erreichbar
- [!] NOT VERIFIED – Sperre je IP hinter einem Proxy (go-live, U8); ohne Proxy gilt die genehmigte Ausnahme SEC-04 in `design.md`
- [!] NOT VERIFIED – Sperre je Konto bei direkten Aufrufen an Supabase (genehmigte Ausnahme SEC-04); CAPTCHA und Rate Limits im Supabase-Dashboard
- [!] NOT VERIFIED (`prototype`) – Umgehen der Anmeldung, Zugriff zwischen Konten als Angriff, XSS/SQL-Injection, Drosselung gewöhnlicher Endpunkte, sensible Daten in Antworten

## Regression und Tests

- [x] Testsuite: 13 Dateien, 72 Tests bestanden, 0 fehlgeschlagen (`npm test`, vor den Prüfläufen)
- [x] Produktions-Build erfolgreich (`npm run build`)
- [x] Sicherheits-Kopfzeilen vorhanden – `curl -i` auf `/`, `/anmelden`, `/registrieren`, `/firmendaten`
- [x] `agentRules` und `experimental.agentUpgrade` sind in Next 16.5.3 gültige Optionen (`config-shared.d.ts:381, 1907`); `⨯ agentUpgrade` beim Start bedeutet „ausgeschaltet“, kein Fehler
- Migrationsprüfung übersprungen – `git diff` zeigt keine Änderung unter `supabase/`
- Kein Feature hat den Status „Deployed“.
- Keine neuen Unit-Tests in diesem Lauf. Der Test zur IP-Sperre aus der Korrektur war vor der Änderung rot. Lücke: Kein Test prüft die IP-Grenze bei gleichzeitigen Versuchen (gehört zu BUG-6).

## E2E-Tests

- Status: **nicht ausgeführt** (`/e2e-tests` für die kritischen Abläufe)

## In diesem Lauf nicht geprüft

- [!] Alle mit `[!]` markierten Punkte und alles mit `↷`
- [!] Darstellung in weiteren Browsern, 375 / 768 / 1440 px, Browserkonsole
- [!] Logging im Produktions-Server (`next start`) und beim Speichern der Firmendaten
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
- **Control / AC:** SEC-04, AC-4, AC-6
- **Sweep:** `grep -nE "gesperrtBis\(nach(Email|Ip)|GRENZE_WARTEND\)" src/features/konto/anmeldesperre.ts` – 2 Treffer; `nachEmail` ist durch die Warteschlange abgesichert, `GRENZE_WARTEND` (Zeile 21) nicht
- **Stand:**
  - **a) IP-Zähler: behoben** (re-verified 2026-12-17). 30 gleichzeitige Anfragen ohne gültiges CAPTCHA mit derselben Quelle: 30 × `captcha_ungueltig`, 0 × „gesperrt“.
  - **b) Warteschlange je Adresse: offen.** Solange jemand laufend 20 oder mehr Anfragen für eine Adresse schickt, wird deren echte Anmeldung abgewiesen, auch von einer anderen Quelle und ohne gültiges CAPTCHA. Gemessen: Dauerangriff über 8 Sekunden, 6 von 6 Anmeldungen abgewiesen.
  - `design.md` → Umsetzungsnotizen führt das als „Bekanntes Restrisiko“. Das ist keine genehmigte Ausnahme SEC-04 (kein Umfang, keine Genehmigung), und „kurz“ stimmt nicht: Die Blockade dauert so lange wie der Angriff.
- **Schritte (b):**
  1. Laufend 20 oder mehr gleichzeitige Anmeldungen mit beliebigem Token für die Adresse des Opfers senden
  2. Das Opfer meldet sich mit gültigem CAPTCHA an
  3. Erwartet: Anmeldung. Tatsächlich: „Zu viele Anfragen“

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

#### BUG-6: Die Grenze je IP-Adresse lässt sich durch gleichzeitige Anfragen überschreiten
- **Severity:** Medium
- **Status:** Deferred (neu in der Nachprüfung, durch die Korrektur zu BUG-2 entstanden)
- **Class:** Eine Grenze zählt nur abgeschlossene Vorgänge; offene Vorgänge kommen an ihr vorbei
- **Control / AC:** SEC-04, AC-6 (`design.md`: „20 Fehlversuche je IP-Adresse in 15 Minuten“)
- **Sweep:** `grep -nE "filter\(\(v\) => v\.zustand === 'fehlgeschlagen'\)" src/features/konto/anmeldesperre.ts` – 1 Treffer (Zeile 65)
- **Beleg:** Gegenprobe außerhalb des Repos: 200 gleichzeitige Versuche mit 200 Adressen aus einer Quelle, alle 200 erreichen die Prüfung. Erst danach ist die Quelle gesperrt.
- **Ausgleich:** CAPTCHA je Versuch, Sperre je E-Mail-Adresse, Supabase-Grenze je IP
- **Schritte:** Mehr als 20 gleichzeitige Anmeldungen mit gültigem CAPTCHA, verschiedenen Adressen und derselben Quelle. Erwartet: höchstens 20 Passwortprüfungen. Laut Code und Gegenprobe: alle. Zur Laufzeit mit echtem CAPTCHA NOT VERIFIED.

#### BUG-7: Mit gefälschter Quelle lässt sich eine fremde IP-Adresse sperren
- **Severity:** Low
- **Status:** Deferred
- **Class:** Sicherheitsentscheidung auf Basis einer vom Client bestimmbaren Kopfzeile
- **Control / AC:** SEC-04, AC-6
- **Sweep:** wie BUG-3 – 1 Treffer
- **Schritte:** Ohne Proxy 20 Fehlversuche (mit gelöstem CAPTCHA) senden und dabei in `X-Forwarded-For` die Adresse des Opfers angeben → deren Anmeldungen sind 15 Minuten gesperrt. Die Ausnahme SEC-04 nennt nur das Umgehen der Grenze, nicht diesen Fall. Mit Proxy (U8) entfällt er.

## Beobachtungen ohne Fehlerstatus

- `design.md` ist an drei Stellen nicht mehr genau: die AC-6-Zeile der Prüftabelle und „Anmelden“ („als offen zählen“ gilt nur noch für die E-Mail-Sperre); die Entscheidung „Anfragen ohne gültiges CAPTCHA sperren niemanden mehr aus“ (siehe BUG-2 b); „sonst unbekannt“ bei der IP-Adresse (Next.js setzt ohne Kopfzeile die Verbindungsadresse ein).
- Der Kommentar über `versuchBeginnen` („gleichzeitige Anfragen kommen nicht an der Grenze vorbei“) stimmt für die IP-Grenze nicht mehr (BUG-6).
- Für U8: Stehen zwei Stufen vor der App, ist der letzte `X-Forwarded-For`-Eintrag die Adresse der vorderen Stufe; alle Nutzer teilen sich dann eine Quelle.
- Ungeprüft: Die App begrenzt Passwörter auf 72 Zeichen, Supabase vermutlich auf 72 Byte.
- Supabase `/recover` und `/otp` sind aktiv, obwohl nicht genutzt; beide verlangen ein CAPTCHA.
- Die Antwort enthält `X-Powered-By: Next.js`. HSTS fehlt bewusst bis zum go-live.
- Der Hinweis nennt „Straße“, das Feld heißt „Straße und Hausnummer“.
- `features/INDEX.md` → Deployments enthält noch die Beispielzeile aus der Vorlage.

## Zusammenfassung

- **Akzeptanzkriterien:** 14 bestanden (in diesem Lauf geprüft oder unverändert übernommen), 0 nicht erfüllt; zu AC-4 und AC-6 bestehen Einschränkungen (BUG-2, BUG-6)
- **Fehler:** 7 (0 critical, 1 high, 3 medium, 3 low) – Fixed: 2, Open: 1, Deferred: 4
- **Sicherheit:** 5 Prüfungen bestanden, 3 Funde offen (BUG-2, BUG-6, BUG-7), 4 Punkte NOT VERIFIED
- **Produktionsreif:** Kein Critical oder High offen; wegen des offenen BUG-2 bleibt der Status „In Review“
- **Empfehlung:** BUG-6 beheben; den Rest von BUG-2 als Ausnahme SEC-04 genehmigen oder die Anmeldung im Design ändern
