# QA-Testergebnisse: PROJ-1 Benutzerkonto & Login

**Getestet:** 2026-12-17 (vierter Lauf, Nachprüfung)
**App-URL:** http://localhost:3000 (Entwicklungsserver)
**Tester:** QA Engineer (KI): ein unabhängiger Prüflauf (Akzeptanz, Sicherheit, Regression), der den Build nicht kannte; Zusammenführung durch die Hauptsitzung, in der auch die Korrekturen entstanden sind
**Umfang:** Nachprüfung – `git diff --stat 9659803..HEAD`, geänderte produktive Datei:
- `src/features/konto/anmeldesperre.ts` (laufende Versuche belegen die Grenze je IP-Adresse; kein gemeinsam genutzter Code)

**Qualitätsstufe:** `prototype` – der Sicherheitsteil ist darauf begrenzt
**Ergebnis:** Produktionsreif – Approved (die Lücken unter „In diesem Lauf nicht geprüft“ bleiben)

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
- [x] Abgewiesen wird nur, solange die Grenzen aus der Ausnahme SEC-04 erreicht sind; andere Quellen bleiben frei – Gegenprobe und 6 Kontrollanmeldungen während einer IP-Blockade

#### AC-5: Gleiche Meldung bei unbekannter Adresse und falschem Passwort
- ↷ bestanden – unverändert seit 2026-12-17, nicht erneut geprüft (`konto.actions.ts:97-104` nicht im Diff)

#### AC-6: Sperre nach 5 Fehlversuchen
- [x] Sechster Versuch wird abgelehnt, auch in anderer Schreibweise und aus anderer Quelle; bei Gleichzeitigkeit nur 5 Prüfungen – Testlauf und Gegenprobe
- [x] Grenze je IP-Adresse hält: 30 gleichzeitige Aufrufe → 20 weitergereicht, 10 kurz abgelehnt; Gegenprobe mit 200 gleichzeitigen Versuchen → 20 geprüft
- ↷ Sperre im Browser nach 5 Fehlversuchen – vom Nutzer am 2026-12-17 bestätigt, vor den Änderungen an `anmeldesperre.ts`
- [!] NOT VERIFIED – zur Laufzeit mit echten Fehlversuchen: ohne Browser kein gültiges CAPTCHA-Token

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
- **EC-2:** [x] Vier Schreibweisen derselben Adresse laufen in eine Warteschlange – 28 parallele Aufrufe: 20 × `captcha_ungueltig`, 8 × `zu_viele_anfragen`; 28 verschiedene Adressen: keine Ablehnung
- **EC-3:** [!] NOT VERIFIED zur Laufzeit – Ausfall nicht herstellbar

## Sicherheit

- [x] Keine Secrets im Client-Bundle (SEC-01) – Dev-Bundle und `.next/static` nach neuem Build: 0 Treffer
- [x] Keine Secrets in der Git-Historie (SEC-01) – `git log --all -p`: 0 Treffer
- [x] Zugangsdaten nie in der URL (SEC-05) – `<form method="post">` auf `/anmelden` und `/registrieren`
- [x] Brute Force: je Adresse höchstens 5, je Quelle höchstens 20 Prüfungen, auch bei Gleichzeitigkeit – Testlauf und Gegenprobe
- [x] Keine Zugangsdaten im Server-Log (SEC-05) – über 4300 Aufrufe, 0 Treffer
- [x] Kurze Blockaden bleiben im Umfang der genehmigten Ausnahme SEC-04: keine 15-Minuten-Sperre, nach dem Ende der Flut sofort frei
- [ ] BUG: Mit gefälschter Quelle lässt sich eine fremde IP-Adresse 15 Minuten sperren (BUG-7, am Code belegt)
- [!] NOT VERIFIED – Sperren nach echten Fehlversuchen zur Laufzeit, gleiche Antwortzeit bei unbekannter Adresse und falschem Passwort: ohne gültiges CAPTCHA nicht erreichbar
- [!] NOT VERIFIED – Sperre je IP hinter einem Proxy (go-live, U8); ohne Proxy gilt die genehmigte Ausnahme SEC-04
- [!] NOT VERIFIED – Sperre je Konto bei direkten Aufrufen an Supabase (genehmigte Ausnahme SEC-04); CAPTCHA und Rate Limits im Supabase-Dashboard
- [!] NOT VERIFIED (`prototype`) – Umgehen der Anmeldung, Zugriff zwischen Konten als Angriff, XSS/SQL-Injection, Drosselung gewöhnlicher Endpunkte, sensible Daten in Antworten

## Regression und Tests

- [x] Testsuite: 13 Dateien, 73 Tests bestanden, 0 fehlgeschlagen (`npm test`, vor dem Prüflauf)
- [x] Produktions-Build erfolgreich (`npm run build`)
- [x] `/anmelden`, `/registrieren`: 200; `/`, `/firmendaten` ohne Sitzung: 307 auf `/anmelden`; Sicherheits-Kopfzeilen auf allen vier
- [x] Keine hängende Warteschlange: nach jeder Flut ging die nächste Anfrage sofort durch
- Migrationsprüfung übersprungen – `git diff` zeigt keine Änderung unter `supabase/`
- Kein Feature hat den Status „Deployed“.
- Keine neuen Unit-Tests in diesem Lauf. Der Test zu BUG-6 aus der Korrektur scheitert gegen den alten Stand (30 statt 20 Prüfungen).
- **Geänderte Prüfung (SEC-08):** Der Test zu BUG-2 erwartet für die 21. Anfrage jetzt eine kurze Ablehnung statt Durchlass. Begründet durch BUG-6 und die Ausnahme SEC-04; keine Sperrzeit und Freigabe danach prüft er weiterhin.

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
- **Status:** Fixed (2026-12-17, re-verified) – 15-Minuten-Sperre behoben; die kurzen Blockaden sind als Ausnahme SEC-04 genehmigt
- **Class:** Anfragen zählen in eine Sperre oder Grenze, bevor die Bot-Prüfung bestanden ist
- **Control / AC:** SEC-04, AC-4, AC-6
- **Sweep:** `grep -nE "gesperrtBis\(nach(Email|Ip)|GRENZE_WARTEND\)" src/features/konto/anmeldesperre.ts` – 2 Treffer: Warteschlange (Ausnahme) und `nachEmail` (durch die Warteschlange abgesichert). Dazu die Grenze je IP (`gesperrtBis(vonIp, …)`), ebenfalls von der Ausnahme genannt.
- **Gemessen:** Während einer Flut auf eine Adresse wurde deren Anmeldung 5 von 6 Mal abgewiesen, direkt danach ging sie durch. Keine 15-Minuten-Sperre.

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
- **Status:** Fixed (2026-12-17, re-verified)
- **Class:** Eine Grenze zählt nur abgeschlossene Vorgänge; offene Vorgänge kommen an ihr vorbei
- **Control / AC:** SEC-04, AC-6
- **Sweep:** `grep -nE "gesperrtBis\(vonIp, GRENZE_IP" src/features/konto/anmeldesperre.ts` – 1 Treffer (die Grenze über laufende und fehlgeschlagene Versuche). Ersetzt den früheren Sweep, der nicht mehr zwischen offen und behoben unterschied.
- **Beleg:** 30 gleichzeitige Aufrufe → 20 weitergereicht; Gegenprobe mit 200 gleichzeitigen Versuchen, Mischfällen, Ablauf und Wellen: nie mehr als 20 Prüfungen je 15 Minuten.

#### BUG-7: Mit gefälschter Quelle lässt sich eine fremde IP-Adresse sperren
- **Severity:** Low
- **Status:** Deferred
- **Class:** Sicherheitsentscheidung auf Basis einer vom Client bestimmbaren Kopfzeile
- **Control / AC:** SEC-04, AC-6
- **Sweep:** wie BUG-3 – 1 Treffer
- **Schritte:** Ohne Proxy 20 Fehlversuche (mit gelöstem CAPTCHA) senden und dabei in `X-Forwarded-For` die Adresse des Opfers angeben → deren Anmeldungen sind 15 Minuten gesperrt. Keine Ausnahme SEC-04 nennt diesen 15-Minuten-Fall (die kurze Blockade dagegen ist genehmigt). Mit Proxy (U8) entfällt er.

## Beobachtungen ohne Fehlerstatus

- Die kurze Ablehnung sagt „Bitte in einigen Minuten erneut versuchen“, obwohl sie meist nach Sekunden endet.
- Eine Anfrage an Supabase, die ohne Antwort hängt, belegt bis zum Zeitlimit auch einen Platz der Grenze je IP-Adresse.
- `design.md` sagt bei der IP-Adresse „sonst unbekannt“; Next.js setzt ohne Kopfzeile die Verbindungsadresse ein.
- Für U8: Stehen zwei Stufen vor der App, ist der letzte `X-Forwarded-For`-Eintrag die Adresse der vorderen Stufe; alle Nutzer teilen sich dann eine Quelle.
- Ungeprüft: Die App begrenzt Passwörter auf 72 Zeichen, Supabase vermutlich auf 72 Byte.
- Supabase `/recover` und `/otp` sind aktiv, obwohl nicht genutzt; beide verlangen ein CAPTCHA.
- Die Antwort enthält `X-Powered-By: Next.js`. HSTS fehlt bewusst bis zum go-live.
- Der Hinweis nennt „Straße“, das Feld heißt „Straße und Hausnummer“.
- `features/INDEX.md` → Deployments enthält noch die Beispielzeile aus der Vorlage.

## Zusammenfassung

- **Akzeptanzkriterien:** 14 bestanden (in diesem Lauf geprüft oder unverändert übernommen), 0 nicht erfüllt
- **Fehler:** 7 (0 critical, 1 high, 3 medium, 3 low) – Fixed: 4, Open: 0, Deferred: 3 (BUG-4, BUG-5, BUG-7, alle Low)
- **Sicherheit:** 6 Prüfungen bestanden, 1 Fund zurückgestellt (BUG-7), 4 Punkte NOT VERIFIED
- **Produktionsreif:** Ja – kein offener Fehler; Status „Approved“
- **Empfehlung:** Einmal im Browser die Sperre nach 5 Fehlversuchen nachprüfen, weil `anmeldesperre.ts` seit der letzten manuellen Probe geändert wurde
