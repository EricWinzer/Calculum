# QA Test Results — PROJ-2 App-Rahmen & Navigation

**Getestet:** 2026-12-17 (erster Lauf) · Re-Verifikation nach BUG-1
**Umfang der Re-Verifikation:** `git log -1 --format=%H -- features/PROJ-2-app-rahmen-navigation/qa-report.md` → `df4722c`; `git diff --stat df4722c..HEAD` → `src/app/(geschuetzt)/error.tsx` (Produktion, geändert), `src/app/(geschuetzt)/error.test.tsx` (Test, neu). Geprüft nach Akzeptanz (EC-4), Sicherheit und Regression, eingeschränkt auf diesen Diff und die offenen Fehler. Alle übrigen Ergebnisse des ersten Laufs stehen unverändert; sie wurden in diesem Lauf nicht erneut geprüft.
**App-URL:** http://localhost:3000 (Dev-Server, `probe.kind: http`). Weiterhin **kein Testkonto und kein Browser**: Laufzeitbelege gibt es nur für den abgemeldeten Zustand (curl). Angemeldete und visuelle Punkte stützen sich auf Quelltext und Tests und sind als `[!]` markiert.
**Prüfer:** QA Engineer (KI), Eigentümer-Sitzung plus ein `qa-engineer`-Lauf für den Diff.
**Automatisierte Tests:** einmal vor dem Lauf, `npm test` → 20 Dateien, 104 bestanden, 0 fehlgeschlagen.
**Qualitätsstufe:** `prototype` (Sicherheit nur Secrets, Zugangsdaten in der URL, Brute Force).

> Legende: `[x]` in diesem Lauf geprüft (mit Beleg) · `[ ] BUG` als fehlerhaft belegt · `[!] NOT VERIFIED` hier nicht prüfbar (mit Grund)

## Akzeptanzkriterien (unverändert seit erstem Lauf, außer EC-4)

- [x] **AC-1** Seitenleiste mit Logo, Bereichen in fester Reihenfolge, Kontomenü — `navigation.rules.ts:2-6`, `seitenleiste.tsx:34-63`, Test `navigation.rules.test.ts`. [!] Darstellung angemeldet nicht gesehen.
- [x] **AC-2** aktiver Eintrag, Tab-Titel — `seitenleiste.tsx:47-48`, `app/layout.tsx:14`; Laufzeit: `curl /anmelden` → `<title>Anmelden · Calculum</title>`. [!] Hervorhebung angemeldet nicht gesehen.
- [x] **AC-3** Platzhalter ohne Knopf — `rechnungen/page.tsx:17-18`, `kunden/page.tsx:17-18`.
- [x] **AC-4** Weiterleitungen — `proxy.ts:16`, `app/page.tsx:6-7`, `konto.actions.ts:71,114`; Tests `proxy.test.ts`, `konto.actions.test.ts`. [!] angemeldeter Ablauf zur Laufzeit nicht gesehen.
- [x] **AC-5** „Seite nicht gefunden“ ohne Rahmen — Laufzeit: `curl /foo.png` → 404 mit Logo, Text und Link „Zur Startseite“, kein `data-slot="sidebar"`. [!] angemeldeter Aufruf nicht gesehen.
- [x] **AC-6** Abgemeldet → Anmeldeseite — `curl -w '%{http_code} %{redirect_url}'`: `/rechnungen`, `/kunden`, `/firmendaten`, `/gibtsnicht`, `/rechnungen/xyz`, `/` → 307 auf `/anmelden`; Anmeldeseite enthält keine Navigation. Ausnahme: BUG-2 (Deferred).
- [x] **AC-7** Hinweisleiste mit Link, nicht schließbar — `firmendaten-hinweis.tsx:31-40`, Test `firmendaten-hinweis.test.tsx`.
- [x] **AC-8** keine Leiste bei vollständigen Daten — `firmendaten-hinweis.tsx:29`, Test `firmendaten-hinweis.test.tsx`.
- [x] **AC-9** keine Leiste auf „Firmendaten“ — `firmendaten/page.tsx` bindet sie nicht ein.
- [x] **AC-10** Kontomenü-Inhalt — `kontomenue.tsx:61-81`, Test `kontomenue.test.tsx`.
- [x] **AC-11** Abmelden — `konto.actions.ts:117-124`, `kontomenue.tsx:43`, Test `kontomenue.test.tsx`; abgemeldet 307 laut AC-6. [!] Zurück-Taste/Router-Cache nach dem Abmelden nicht geprüft.
- [x] **AC-12** Darstellung folgt dem Gerät — `darstellung-skript.tsx:7`, Tests `darstellung-skript.test.ts`, `darstellung.test.tsx`, `darstellung.rules.test.ts`. [!] Sichtbares Ergebnis nicht gesehen.
- [x] **AC-13** Wahl gilt sofort und bleibt — `darstellung.tsx:63-73`, Skript im `<head>` (curl `/anmelden`, `/registrieren`). [!] Kein Aufblitzen: Sichtprüfung nötig.
- [!] **AC-14** unter 768 px nur mobile Leiste — NOT VERIFIED, kein Viewport. Im Code: `mobile-leiste.tsx:8`, `sidebar.tsx:210`, `use-mobile.tsx`.
- [!] **AC-15** Schublade schließt bei Eintrag, Escape, Tippen daneben — NOT VERIFIED, Interaktion nur im Client. Im Code: `seitenleiste.tsx:50`, `sidebar.tsx:184`.
- [!] **AC-16** Sprunglink als erstes Tab-Ziel, sichtbarer Fokus — NOT VERIFIED, Browser nötig. Im Code: `(geschuetzt)/layout.tsx:14-23`, `globals.css:155-158`.

## Randfälle

- [x] **EC-1** abgelaufene Sitzung — `curl -H 'RSC: 1' /kunden` → 307 auf `/anmelden`; `zugang.ts:15-20`. [!] echte abgelaufene Sitzung nicht geprüft.
- [x] **EC-2** Firmendaten nicht ladbar → keine Leiste — `firmendaten-hinweis.tsx:14,22-28`, Tests `firmendaten-hinweis.test.tsx`.
- [x] **EC-3** Leiste nach dem Speichern weg — Leiste gehört zur Seite, `revalidatePath` in `firmendaten.actions.ts:31`. [!] Ablauf zur Laufzeit nicht geprüft.
- [x] **EC-4** „Erneut versuchen“ lädt die Server-Daten neu — **behoben, siehe BUG-1 (Status: Fixed, re-verified)**. Belege in dieser Re-Verifikation: `error.tsx:7,11` (`(retry ?? reset)()`); `node_modules/next/dist/client/components/error-boundary.js:43-47` (`retry` ruft `router.refresh()`, dann `reset`) und `:110-115` (übergibt `retry`); Komponententest `error.test.tsx` (2/2 grün); Gegenprobe mit Rückbau auf `reset` → 1 von 2 rot (`expected vi.fn() to be called 1 times, got 0`). [!] Der echte Neuladen-Zyklus (Dienst aus, „Erneut versuchen“, Dienst an, Erfolg) ist nicht herstellbar: kein Testkonto, kein Browser.
- [x] **EC-5** lange E-Mail gekürzt — `kontomenue.tsx:54-62`, Test `kontomenue.test.tsx`. [!] Layout heil: kein Viewport.
- [x] **EC-6** Speicher gesperrt — `darstellung.tsx:19-25,68-72`, Tests `darstellung.test.tsx`, `darstellung-skript.test.ts`.
- [x] **EC-7** Abmelden läuft bereits / scheitert — `kontomenue.tsx:33-46`, Tests `kontomenue.test.tsx`.

## Sicherheitsprüfung (`quality: prototype`, Re-Verifikation)

- [x] Authentifizierung (SEC-03): `/rechnungen`, `/kunden`, `/firmendaten` → 307 auf `/anmelden` (curl, abgemeldet). Der Diff ändert den Proxy nicht.
- [x] Secrets im Diff: `git diff df4722c..HEAD | grep -niE "key|secret|token|password|sk_|eyJ"` → 0 Treffer.
- [x] Keine Secrets im Client-Bundle und im Git-Verlauf (erster Lauf, unverändert).
- [x] Zugangsdaten nie in der URL (erster Lauf, unverändert; der Diff enthält kein Formular).
- [x] Brute Force: nicht anwendbar (PROJ-2 prüft keine Zugangsdaten).
- [!] Autorisierung über Nutzergrenzen, Eingabe-Injection, Rate Limiting, sensible Daten in Antworten, Sicherheits-Header (SEC-06) — NOT VERIFIED — prototype.

## Regression (Re-Verifikation)

- [x] Suite-Lauf: `suite-2.log` → 20 Dateien, 104 bestanden, 0 fehlgeschlagen.
- [x] `npx tsc --noEmit` und `eslint` auf den geänderten Dateien: Exit 0 (Lauf des Prüfers).
- [x] Firmendaten-Seite (PROJ-1) läuft über die Rahmen-Fehlerseite mit `retry` (`firmendaten/page.tsx:12`, `firmendaten.data.ts:13-14`) — Quelltext.
- [x] Abgemeldet unverändert: `/rechnungen`, `/kunden`, `/firmendaten` → 307 auf `/anmelden`.
- [!] Deployed-Features: keine vorhanden; PROJ-1 (Approved, nicht deployed) nur über Quelltext und Suite abgedeckt.

## E2E-Tests
Status: **nicht gelaufen** (`/e2e-tests` für kritische Abläufe).

## Aufzeichnung durch den Nutzer

- [x] AC-1, AC-2, AC-3, AC-4, AC-5, AC-11 — verified by the user (Gerät nicht angegeben), 2026-12-17. Der Nutzer meldet: „Alles funktioniert, wie es soll“. Nicht einzeln notiert: Zurück-Taste nach dem Abmelden (AC-11).
- [x] AC-6 bis AC-10 — verified by the user (iPhone 17e), 2026-12-18.
- [x] AC-11 (Zurück-Taste) — verified by the user (Mac und iPhone 17e), 2026-12-18: nach dem Abmelden ist nur die Anmeldeseite erreichbar, auch nach mehrmaligem Zurück.
- [x] Geklärt am 2026-12-18 durch eine Produktionsprüfung (`npm run build`, `npm start`, Anmeldung und Abmeldung auf dem iPhone): Die Meldungen erscheinen im Produktionsbetrieb nicht. Sie waren ein Entwicklungsartefakt, kein Befund für PROJ-2. Ursprünglich: auf dem iPhone erschienen beim Abmelden zwei Konsolenmeldungen („stream is closing or closed“, „Cannot close a writable stream that is closed or errored“). Keine Turnstile-Meldung, daher nicht als Drittanbieter-Hinweis übernommen. Zusätzlich „[HMR] connected“ (nur Entwicklungsmodus, Info).
- [x] AC-12 bis AC-17 — verified by the user (iPhone 17e), 2026-12-18. AC-17 (Kopfleiste fixiert) wurde nach der Änderung `a26787b` bestätigt.
- [x] EC-1, EC-3 — verified by the user (iPhone 17e), 2026-12-18.
- [x] EC-5 — verified by the user (iPhone 17e), 2026-12-18: lange E-Mail-Adresse im Kontomenü wird abgeschnitten, Layout bleibt stehen. Die Anmeldung mit dieser Adresse funktioniert.
- [x] Konsolenmeldungen beim Abmelden — 2026-12-18 im Produktionsbetrieb nicht reproduziert (Entwicklungsartefakt)

## Nicht geprüft in diesem Lauf

- [!] Angemeldete Abläufe zur Laufzeit: EC-1 und EC-3 nicht geprüft (AC-1 bis AC-5 und AC-11 vom Nutzer bestätigt, siehe oben)
- [!] Neuladen-Zyklus nach einem echten Serverfehler (EC-4) — kein Testkonto, Dienst nicht gezielt störbar
- [!] Darstellung, kein Aufblitzen (AC-12, AC-13) — kein Browser
- [!] Layout bei 375, 768 und 1440 px (AC-14, EC-5) — kein Viewport
- [!] Schublade: Escape, Tippen daneben (AC-15); Tab-Reihenfolge und Fokus (AC-16) — Interaktion nur im Client
- [x] Browserkonsole — verified by the user (iPhone 17e), 2026-12-18: Einträge von Turnstile (Cloudflare, Skript `flexible:1`) auf `localhost:3000` und `192.168.1.69:3000`: Frame-Blockade („Blocked a frame with origin https://challenges.cloudflare.com …“), `NaN`, `%c%o`, `%c%d`. Der Nutzer hat sie als Drittanbieter-Hinweis übernommen. Turnstile-Feld sichtbar, Anmeldung klappt. Die Einträge `%c%o` und `%c%d` wurden nicht im Wortlaut gesehen; die Zuordnung zu Turnstile beruht auf dem gleichen Stack.
- [!] Cross-Browser — kein Browser
- [!] Übrige Sicherheitspunkte der Stufe `standard` und höher — Stufe `prototype`

## Gefundene Fehler

### BUG-1: „Erneut versuchen“ in der Fehleranzeige lädt die Seite nicht neu
- **Schweregrad:** Medium
- **Status:** Fixed (2026-12-17, re-verified)
- **Klasse:** Fehlergrenze ruft `reset` statt `retry` auf, der Server-Daten nicht neu lädt
- **AC/EC:** EC-4; betraf auch `/firmendaten` (PROJ-1)
- **Sweep:** `grep -rL "retry" src/app --include=error.tsx` — vorher 1 Treffer, jetzt 0 Treffer (Fix in `536a641`)
- **Fix:** `src/app/(geschuetzt)/error.tsx` nutzt `(retry ?? reset)()`; neuer Test `error.test.tsx`
- **Schritte (ursprünglich):** angemeldet `/rechnungen` oder `/firmendaten` öffnen, während Supabase kurz nicht erreichbar ist; Dienst wieder erreichbar machen; „Erneut versuchen“ klicken; Fehleranzeige blieb.

### BUG-2: Unbekannte Adresse mit Bild-Endung zeigt abgemeldet „Seite nicht gefunden“ statt der Anmeldeseite
- **Schweregrad:** Low
- **Status:** Deferred
- **Klasse:** Proxy-Matcher nimmt Pfade nach Endung aus statt nach echten statischen Dateien
- **AC/EC:** AC-6 (Randfall; zeigt keine geschützten Inhalte)
- **Sweep:** `grep -n "matcher" src/proxy.ts` — 1 Treffer (`src/proxy.ts:27`)
- **Schritte:** abgemeldet `curl -s -o /dev/null -w '%{http_code}' http://localhost:3000/foo.png` → 404 statt 307
- **Re-Verifikation:** Diff berührt `src/proxy.ts` nicht (`git diff df4722c..HEAD -- src/proxy.ts` leer).

### BUG-3: Tab-Titel der 404-Seite lautet nur „Calculum“
- **Schweregrad:** Low
- **Status:** Deferred
- **Klasse:** Seite ohne eigenen Titel
- **AC/EC:** keine AC verlangt es; kosmetisch
- **Sweep:** `grep -L "title" src/app/not-found.tsx` — 1 Treffer
- **Schritte:** `curl /foo.png` → `<title>Calculum</title>`
- **Re-Verifikation:** Diff berührt `src/app/not-found.tsx` nicht.

## Beobachtungen (keine Fehler, nicht Teil von PROJ-2)

- Möglicher Umleitungskreis `/anmelden` → `/` → `/anmelden`, wenn eine Sitzung serverseitig widerrufen ist, das JWT aber lokal noch gültig (Proxy `getClaims`, `sitzung.ts:42`, gegen `getUser`, `zugang.ts:17`). Hängt vom Schlüsseltyp ab; nicht geprüft; PROJ-1-Code.
- Unbekannte Adresse ohne Anmeldung (`/gibtsnicht`) → 307 auf `/anmelden` statt 404. Ob das gewollt ist, nicht gegen die Spec geprüft; Proxy-Verhalten, nicht durch den Diff verursacht.
- Antworten tragen `X-Powered-By: Next.js` (`poweredByHeader: false` würde das beheben).
- Der Rahmen-Toaster beginnt bis zum ersten Effekt hell, falls sofort ein Toast erscheint (Vermutung, Low).

## Zusammenfassung

- **Akzeptanzkriterien:** im Rahmen des Möglichen bestanden (Code, Tests, abgemeldete Laufzeit); AC-14, AC-15, AC-16 nicht prüfbar; angemeldete Abläufe nicht gesehen.
- **Randfälle:** 7/7 bestanden (EC-4 nach Fix), mit offenen Laufzeitanteilen.
- **Fehler:** 3 gesamt (0 kritisch, 0 hoch, 1 mittel, 2 niedrig) — **Fixed: 1 (BUG-1)**, Open: 0, Deferred: 2 (BUG-2, BUG-3).
- **Sicherheit:** Prototype-Prüfungen bestanden; übrige Punkte NOT VERIFIED — prototype.
- **Produktionsreif:** **Ja (2026-12-18).** Keine offenen Fehler; BUG-1 ist behoben, BUG-2 und BUG-3 sind Deferred und nicht blockierend. Die Sichtprüfung hat der Nutzer auf dem iPhone 17e bzw. am Mac bestätigt (AC-1 bis AC-17, EC-1, EC-3, EC-5), die Konsolenmeldungen beim Abmelden sind im Produktionsbetrieb nicht aufgetreten. Nicht geprüft bleiben EC-4 im echten Dienstausfall und Cross-Browser-Tests; sie sind nicht blockierend. Der Status ist **Approved**.
- **Zum Abschluss:** Sichtprüfung erledigt (Aufzeichnung unten, bestätigt 2026-12-18). `/e2e-tests` ist optional.

### Aufzeichnung der Sichtprüfung (Schritte für dich)

1. Mit deinem Testkonto anmelden: Es erscheinen die Seitenleiste und die Reihenfolge Rechnungen, Kunden, Firmendaten; der aktive Eintrag ist hervorgehoben; der Tab-Titel lautet „Rechnungen · Calculum“. (AC-1, AC-2, AC-4)
2. Auf „Rechnungen“ und „Kunden“ prüfen: Bei unvollständigen Firmendaten steht oben die Hinweisleiste mit Link; auf „Firmendaten“ fehlt sie; nach dem Vervollständigen verschwindet sie ohne Neuladen. (AC-7, AC-9, EC-3)
3. Kontomenü öffnen: E-Mail, Darstellung System/Hell/Dunkel mit der aktiven Wahl, Abmelden. Hell/Dunkel umschalten, Seite neu laden, Wahl bleibt, ohne kurzes Aufblitzen. (AC-10, AC-12, AC-13)
4. Abmelden, dann die Zurück-Taste: Keine geschützte Seite erscheint. (AC-11)
5. Fenster auf 375 px: Seitenleiste ausgeblendet, schmale Leiste oben mit „Navigation öffnen“; die Schublade schließt bei Eintrag, Escape und Klick daneben. (AC-14, AC-15)
6. Bei 768 und 1440 px: Seitenleiste fest sichtbar, Layout ohne Verschiebung. Mit der Tab-Taste auf einer geschützten Seite: erster Fokus „Zum Inhalt springen“, alle Einträge mit sichtbarem Fokusring. (AC-14, AC-16, EC-5)
7. Browserkonsole auf allen Seiten: keine Fehler.

> „Produktionsreif: JA“ hieße nur „keine kritischen oder hohen Fehler“. Die nicht geprüften Punkte oben bleiben offen, bis die Aufzeichnung vorliegt.
