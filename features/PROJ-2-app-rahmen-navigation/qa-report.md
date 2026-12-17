# QA Test Results — PROJ-2 App-Rahmen & Navigation

**Getestet:** 2026-12-17
**App-URL:** http://localhost:3000 (Dev-Server, `probe.kind: http`). Es stand **kein Testkonto und kein Browser** zur Verfügung: Laufzeitbelege gibt es nur für den abgemeldeten Zustand (curl). Alles, was angemeldet oder im Browser sichtbar ist, stützt sich auf Quelltext und Unit-Tests und ist unten als solches gekennzeichnet.
**Prüfer:** QA Engineer (KI), drei getrennte `qa-engineer`-Läufe (Akzeptanz, Sicherheit, Regression); der Bericht stammt von der Eigentümer-Sitzung.
**Umfang:** `full` (erster Lauf). Qualitätsstufe `prototype`: Sicherheitsprüfung auf Secrets, Zugangsdaten in der URL und Brute Force beschränkt.
**Automatisierte Tests:** einmal vor den Läufen, `npm test` → 19 Dateien, 102 bestanden, 0 fehlgeschlagen.

> Legende: `[x]` in diesem Lauf geprüft (mit Beleg) · `[ ] BUG` als fehlerhaft belegt · `[!] NOT VERIFIED` hier nicht prüfbar (mit Grund)

## Akzeptanzkriterien

- [x] **AC-1** Seitenleiste mit Logo, Bereichen in fester Reihenfolge, Kontomenü — `navigation.rules.ts:2-6`, `seitenleiste.tsx:34-63`, Test `navigation.rules.test.ts`. [!] Darstellung angemeldet nicht gesehen (keine Anmeldung).
- [x] **AC-2** aktiver Eintrag, Tab-Titel — `seitenleiste.tsx:47-48` (`isActive`, `aria-current`), Titelvorlage `app/layout.tsx:14`; Laufzeit: `curl /anmelden` → `<title>Anmelden · Calculum</title>`. [!] Hervorhebung angemeldet nicht gesehen.
- [x] **AC-3** Platzhalter ohne Knopf — `rechnungen/page.tsx:17-18`, `kunden/page.tsx:17-18` (kein `aktion`).
- [x] **AC-4** Weiterleitungen — `proxy.ts:16`, `app/page.tsx:6-7`, `konto.actions.ts:71,114`; Tests `proxy.test.ts`, `konto.actions.test.ts`. [!] angemeldeter Ablauf zur Laufzeit nicht gesehen.
- [x] **AC-5** „Seite nicht gefunden“ ohne Rahmen — Laufzeit: `curl /foo.png` → 404 mit Logo, Text und Link „Zur Startseite“, kein `data-slot="sidebar"`; `not-found.tsx`. [!] angemeldeter Aufruf nicht gesehen.
- [x] **AC-6** Abgemeldet → Anmeldeseite — `curl -w '%{http_code} %{redirect_url}'`: `/rechnungen`, `/kunden`, `/firmendaten`, `/gibtsnicht`, `/rechnungen/xyz`, `/` → 307 auf `/anmelden`; HTML der Anmeldeseite enthält keine Navigation. Ausnahme: BUG-2.
- [x] **AC-7** Hinweisleiste mit Link, nicht schließbar — `firmendaten-hinweis.tsx:31-40`, Test `firmendaten-hinweis.test.tsx`.
- [x] **AC-8** keine Leiste bei vollständigen Daten — `firmendaten-hinweis.tsx:29`, Test `firmendaten-hinweis.test.tsx`.
- [x] **AC-9** keine Leiste auf „Firmendaten“ — `firmendaten/page.tsx` bindet sie nicht ein (Quelltext).
- [x] **AC-10** Kontomenü-Inhalt — `kontomenue.tsx:61-81`, Test `kontomenue.test.tsx`.
- [x] **AC-11** Abmelden — `konto.actions.ts:117-124`, Weiterleitung `kontomenue.tsx:43`, Test `kontomenue.test.tsx`; abgemeldet 307 laut AC-6. [!] Zurück-Knopf/Router-Cache nach dem Abmelden nicht geprüft (kein Browser).
- [x] **AC-12** Darstellung folgt dem Gerät — `darstellung-skript.tsx:7`, Tests `darstellung-skript.test.ts`, `darstellung.test.tsx`, `darstellung.rules.test.ts`. [!] Sichtbares Ergebnis nicht gesehen.
- [x] **AC-13** Wahl gilt sofort und bleibt — `darstellung.tsx:63-73`, Skript im `<head>` (curl `/anmelden`, `/registrieren`), Tests wie AC-12. [!] Kein Aufblitzen: braucht Sichtprüfung.
- [!] **AC-14** unter 768 px nur mobile Leiste — NOT VERIFIED, kein Viewport. Im Code: `mobile-leiste.tsx:8` (`md:hidden`), `sidebar.tsx:210`, `use-mobile.tsx`.
- [!] **AC-15** Schublade schließt bei Eintrag, Escape, Tippen daneben — NOT VERIFIED, Interaktion nur im Client. Im Code: `seitenleiste.tsx:50`, Sheet-`onOpenChange` `sidebar.tsx:184`.
- [!] **AC-16** Sprunglink als erstes Tab-Ziel, sichtbarer Fokus — NOT VERIFIED, braucht Browser. Im Code: `(geschuetzt)/layout.tsx:14-23`, `globals.css:155-158`.

## Randfälle

- [x] **EC-1** abgelaufene Sitzung — `curl -H 'RSC: 1' /kunden` → 307 auf `/anmelden`; `zugang.ts:15-20`. [!] echte abgelaufene Sitzung nicht geprüft.
- [x] **EC-2** Firmendaten nicht ladbar → keine Leiste — `firmendaten-hinweis.tsx:14,22-28`, Tests `firmendaten-hinweis.test.tsx`.
- [x] **EC-3** Leiste nach dem Speichern weg — Leiste gehört zur Seite (`rechnungen/page.tsx:16`), `revalidatePath` in `firmendaten.actions.ts:31`. [!] Ablauf zur Laufzeit nicht geprüft.
- [ ] BUG **EC-4** „Erneut versuchen“ lädt nicht neu — siehe BUG-1.
- [x] **EC-5** lange E-Mail gekürzt — `kontomenue.tsx:54-62`, Test `kontomenue.test.tsx`. [!] Layout heil: kein Viewport.
- [x] **EC-6** Speicher gesperrt — `darstellung.tsx:19-25,68-72`, Tests `darstellung.test.tsx`, `darstellung-skript.test.ts`.
- [x] **EC-7** Abmelden läuft bereits / scheitert — `kontomenue.tsx:33-46`, Tests `kontomenue.test.tsx`.

## Sicherheitsprüfung (`quality: prototype`)

- [x] Authentifizierung (SEC-03): alle geschützten und unbekannten Adressen, auch `HEAD`, RSC-Wechsel, gefälschte Cookies/JWT → 307 auf `/anmelden` ohne Inhalt (curl); `proxy.ts:13-14`; zweite Schicht `zugang.ts`, Layout und Seiten.
- [x] Keine Secrets im Client-Bundle — Suche in 25 Chunks, `.next/static`, `.next/dev/static`: 0 Treffer.
- [x] Keine Secrets im Git-Verlauf — `git log --all -p` über 26 Commits: 0 Treffer; `.env*` ignoriert.
- [x] Zugangsdaten nie in der URL — in den PROJ-2-Dateien kein `<form`/GET-Submit; Anmeldeformular `method="post"`.
- [x] `dangerouslySetInnerHTML` (SEC-02) — nur konstante Daten, 1 Treffer in `src`, Nutzerwerte landen nie im HTML.
- [x] Brute Force — nicht anwendbar: PROJ-2 prüft keine Zugangsdaten; keine `[user]`-Aufgaben in `tasks.md`.
- [!] Autorisierung über Nutzergrenzen, Eingabe-Injection, Rate Limiting, Antwortdaten, Sicherheits-Header (SEC-06) — NOT VERIFIED — prototype. PROJ-2 legt keine neuen Server-Operationen an.

## E2E-Tests
Status: **nicht gelaufen** (`/e2e-tests` für kritische Abläufe).

## Neue Unit-Tests dieses Laufs
Keine; die Logik ist bereits durch die 6 Testdateien aus `/build` abgedeckt, die dort einen Rot-Beweis haben.

## Nicht geprüft in diesem Lauf

- [!] Alle angemeldeten Abläufe zur Laufzeit (AC-1 bis AC-5, AC-11, EC-1, EC-3) — kein Testkonto
- [!] Darstellung, kein Aufblitzen, Hell/Dunkel sichtbar (AC-12, AC-13) — kein Browser
- [!] Layout bei 375, 768 und 1440 px (AC-14, EC-5) — kein Viewport
- [!] Schublade: Escape, Tippen daneben (AC-15) und Tab-Reihenfolge/Fokus (AC-16) — Interaktion nur im Client
- [!] Browserkonsole fehlerfrei — keine DevTools
- [!] Cross-Browser — kein Browser

## Gefundene Fehler

### BUG-1: „Erneut versuchen“ in der Fehleranzeige lädt die Seite nicht neu
- **Schweregrad:** Medium
- **Status:** Open
- **Klasse:** Fehlergrenze ruft `reset` statt `retry` auf, der Server-Daten nicht neu lädt
- **AC/EC:** EC-4; wirkt auch auf `/firmendaten` (PROJ-1), dessen Fehler vorher von `src/app/error.tsx` mit `(retry ?? reset)()` behandelt wurde
- **Sweep:** `grep -rL "retry" src/app --include=error.tsx` — 1 Treffer (`src/app/(geschuetzt)/error.tsx`)
- **Schritte:**
  1. Angemeldet `/rechnungen` oder `/firmendaten` öffnen, während Supabase kurz nicht erreichbar ist (Fehleranzeige erscheint)
  2. Dienst wieder erreichbar machen, „Erneut versuchen“ klicken
  3. Erwartet: Seite lädt neu und zeigt den Inhalt
  4. Tatsächlich: Fehleranzeige bleibt; `reset` setzt nur den Fehlerzustand zurück (`node_modules/next/dist/client/components/error-boundary.js:39-47`), erst `retry` ruft `router.refresh()` auf
- **Umgehung:** Seite neu laden (F5) oder anderen Navigationseintrag wählen
- Nicht zur Laufzeit provoziert; belegt aus Code und Next-Quellen, vom Eigentümer nachgelesen.

### BUG-2: Unbekannte Adresse mit Bild-Endung zeigt abgemeldet „Seite nicht gefunden“ statt der Anmeldeseite
- **Schweregrad:** Low
- **Status:** Deferred
- **Klasse:** Proxy-Matcher nimmt Pfade nach Endung aus statt nach echten statischen Dateien
- **AC/EC:** AC-6 (Randfall; zeigt keine geschützten Inhalte)
- **Sweep:** `grep -n "matcher" src/proxy.ts` — 1 Treffer (`src/proxy.ts:27`)
- **Schritte:** abgemeldet `curl -s -o /dev/null -w '%{http_code}' http://localhost:3000/foo.png` → 404 statt 307

### BUG-3: Tab-Titel der 404-Seite lautet nur „Calculum“
- **Schweregrad:** Low
- **Status:** Deferred
- **Klasse:** Seite ohne eigenen Titel
- **AC/EC:** keine AC verlangt es; kosmetisch
- **Sweep:** `grep -L "title" src/app/not-found.tsx` — 1 Treffer
- **Schritte:** `curl /foo.png` → `<title>Calculum</title>`

## Beobachtungen (keine Fehler, nicht Teil von PROJ-2)

- Möglicher Umleitungskreis `/anmelden` → `/` → `/anmelden`, wenn eine Sitzung serverseitig widerrufen ist, das JWT aber noch lokal gültig (Proxy `getClaims`, `sitzung.ts:42`, gegen `getUser`, `zugang.ts:17`). Hängt vom Schlüsseltyp des Projekts ab; nicht geprüft; PROJ-1-Code.
- Antworten tragen `X-Powered-By: Next.js` (`poweredByHeader: false` würde das beheben).
- Der Rahmen-Toaster beginnt bis zum ersten Effekt hell, falls sofort ein Toast erscheint (Vermutung, Low).

## Zusammenfassung

- **Akzeptanzkriterien:** 13/16 im Rahmen des Möglichen bestanden (Code, Tests, abgemeldete Laufzeit), 3 nicht geprüft (AC-14, AC-15, AC-16); viele weitere sind zusätzlich im angemeldeten Zustand/Browser nicht gesehen (siehe oben)
- **Randfälle:** 6/7 bestanden, 1 Fehler (EC-4)
- **Fehler:** 3 gesamt (0 kritisch, 0 hoch, 1 mittel, 2 niedrig) — Open: 1, Deferred: 2
- **Sicherheit:** 6/7 Prüfungen bestanden, 1 Sammelposten NOT VERIFIED (prototype)
- **Produktionsreif:** NEIN, solange BUG-1 offen ist; kein blockierender Fehler (Critical/High), aber ein Mittel-Fehler ist zur Behebung vorgeschlagen
- **Empfehlung:** BUG-1 beheben (`/build PROJ-2`), danach Sichtprüfung angemeldet (375/768/1440 px, Tab-Taste, Konsole) durch dich oder `/e2e-tests`

> „Produktionsreif: JA“ hieße nur „keine kritischen/hohen Fehler“. Die nicht geprüften Punkte oben bleiben offen.
