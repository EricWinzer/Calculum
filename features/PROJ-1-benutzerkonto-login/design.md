# PROJ-1 — Technisches Design: Benutzerkonto & Login

> Das technische Design (das WIE) zu `spec.md`. Zwei Leser: Eric (gibt frei) und `/build` (baut
> danach). Kein Code, aber so genau, dass nichts geraten werden muss.
> Owner: `/architecture`. Der Status steht nur in `features/INDEX.md`.

## Komponentenstruktur

```
Öffentlicher Bereich  (Layout: zentrierte Karte, Logo mit „Calculum“ darüber)
+-- /anmelden
|   +-- Formular: E-Mail, Passwort, Turnstile-Feld, Knopf „Anmelden“
|   +-- Meldungsbereich (falsche Daten · Sperre mit Minuten · Dienst nicht erreichbar)
|   +-- Link „Noch kein Konto? Registrieren“
+-- /registrieren
    +-- Formular: E-Mail, Passwort (Hinweis „mindestens 10 Zeichen“), Turnstile-Feld,
    |   Knopf „Konto anlegen“
    +-- Meldungsbereich („Registrierung nicht möglich“ mit Link zur Anmeldung · Dienstfehler)
    +-- Link „Schon ein Konto? Anmelden“

Geschützter Bereich  (vorläufiger Rahmen bis PROJ-2: Logo, angemeldete E-Mail, Knopf „Abmelden“)
+-- /firmendaten
    +-- Seitenkopf „Firmendaten“ mit einem Satz Erklärung
    +-- Hinweis „Es fehlen noch: …“ (nur solange unvollständig, AC-13)
    +-- Formular in Abschnitten: Firma und Anschrift · Steuern · Bankverbindung · Kontakt · Fußzeile
    +-- Knopf „Speichern“ (Hauptaktion) → Toast „Firmendaten gespeichert.“
```

Die Knöpfe „Anmelden“, „Konto anlegen“ und „Speichern“ sind gesperrt, solange die Anfrage läuft.
„Anmelden“ und „Konto anlegen“ sind außerdem gesperrt, bis das Turnstile-Feld ein Token geliefert hat.

## Code-Struktur

| Modul / Pfad | Aufgabe und Schnittstelle | Darf nutzen |
| --- | --- | --- |
| `src/features/konto/konto.schema.ts` | Eingaben für Registrierung und Anmeldung: E-Mail (getrimmt, kleingeschrieben, max. 254, gültiges Format), Passwort (10–72 Zeichen), CAPTCHA-Token (nicht leer) | Zod |
| `src/features/konto/konto.rules.ts` | Meldungstexte je Ergebniscode; Wartezeit in ganzen Minuten (aufgerundet, mindestens 1) aus „gesperrt bis“ und „jetzt“ | rein |
| `src/features/konto/anmeldesperre.rules.ts` | Entscheidung aus den gezählten Versuchen und „jetzt“: frei oder gesperrt bis (Regel unter Datenmodell) | rein |
| `src/features/konto/anmeldesperre.ts` | Server-only. Zähler im Arbeitsspeicher: `versuchBeginnen(email, ip)` → frei mit Versuchs-Kennung oder gesperrt bis; `versuchAbschliessen(kennung, ergebnis)` mit Ergebnis erfolgreich, fehlgeschlagen oder neutral | `anmeldesperre.rules.ts` |
| `src/features/konto/konto.actions.ts` | Server Actions `registrieren`, `anmelden`, `abmelden`. Ergebnis: Weiterleitung oder Fehlercode mit Feldfehlern | Schema, Regeln, Sperre, `src/lib/supabase/server.ts` |
| `src/features/konto/anmelde-formular.tsx`, `registrier-formular.tsx`, `turnstile-feld.tsx`, `abmelden-knopf.tsx` | Client-Komponenten der Formulare | Actions, Schema, `src/components/ui/` |
| `src/features/firmendaten/firmendaten.schema.ts` | Alle Felder mit Normalisierung und Formatprüfung (Datenmodell unten); gilt im Browser und auf dem Server | Zod, `src/lib/formate/*.rules.ts` |
| `src/features/firmendaten/firmendaten.rules.ts` | `fehlendePflichtangaben(daten)` → Liste der fehlenden Bezeichnungen, leer heißt vollständig. Später auch für PROJ-2 (Hinweisleiste) und PROJ-4 (Ausstellen) | Schema |
| `src/features/firmendaten/firmendaten.data.ts` | Server-only: `firmendatenLaden()`, `firmendatenSpeichern(daten)` für den angemeldeten Nutzer, immer mit dessen Sitzung | `src/lib/supabase/server.ts` |
| `src/features/firmendaten/firmendaten.actions.ts` | Server Action `firmendatenSpeichern`: Anmeldung prüfen, erneut validieren, speichern | Schema, Data, `src/lib/auth/zugang.ts` |
| `src/features/firmendaten/firmendaten-formular.tsx` | Client-Formular (react-hook-form mit dem Schema) | Actions, Schema, Regeln, UI |
| `src/lib/formate/iban.rules.ts`, `ust-idnr.rules.ts`, `laender.rules.ts` | Geteilte Formatprüfungen und Länderliste; PROJ-3 nutzt USt-IdNr. und Länder für Kunden | rein |
| `src/lib/auth/zugang.ts` | Server-only `angemeldetenNutzerHolen()`: Nutzer, sonst Weiterleitung auf `/anmelden`. Jede geschützte Seite und Action ruft sie auf | `src/lib/supabase/server.ts` |
| `src/lib/supabase/server.ts` (ändern), `src/lib/supabase/sitzung.ts` (neu) | Zeitlimit 10 Sekunden je Supabase-Aufruf; Auffrischen der Sitzung für den Proxy | `@supabase/ssr` |
| `src/components/marke/logo.tsx` | ARIES-Logo (hell und dunkel) mit „Calculum“; PROJ-2 nutzt es in der Seitenleiste | `public/brand/` |
| `src/proxy.ts` | Sitzung auffrischen und weiterleiten (AC-8, AC-9) | `src/lib/supabase/sitzung.ts` |
| `src/app/(oeffentlich)/layout.tsx`, `…/anmelden/page.tsx`, `…/registrieren/page.tsx` | Karte mit Logo; bindet die Formulare ein | Feature-Komponenten, Logo |
| `src/app/(geschuetzt)/layout.tsx`, `…/firmendaten/page.tsx` | Vorläufiger Rahmen; Seite lädt Firmendaten auf dem Server | `zugang.ts`, Firmendaten-Data, Formular |
| `src/app/page.tsx`, `src/app/layout.tsx`, `src/app/globals.css`, `src/app/error.tsx` | Startseite leitet weiter; Sprache `de`, Schriften Inter und JetBrains Mono, Toaster; Farb-Tokens aus `docs/design-system.md`; Fehlerseite | — |

## Footprint

- **Code und Tests:** die Module oben. Tests direkt daneben: `konto.schema.test.ts`,
  `anmeldesperre.rules.test.ts`, `anmeldesperre.test.ts`, `konto.actions.test.ts` (Supabase
  nachgebildet), `firmendaten.schema.test.ts`, `firmendaten.rules.test.ts`, `iban.rules.test.ts`,
  `ust-idnr.rules.test.ts`.
- **Migrationen, Tabellen, Zugriffsregeln:** `supabase/config.toml` (über `supabase init`);
  `supabase/migrations/<zeit>_firmendaten.sql` mit Tabelle `firmendaten`, Row Level Security, zwei
  Richtlinien (eigene Zeile lesen, eigene Zeile ändern) und Trigger `konto_angelegt` auf
  `auth.users`.
- **Umgebungsvariablen:** `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (vorhanden),
  `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (neu). Der Turnstile-Secret-Key steht nur im Supabase-Dashboard.
  Kein Secret Key von Supabase in der App.
- **Pakete:** `@marsidev/react-turnstile`.
- **Anknüpfungspunkte:** `src/proxy.ts`; `src/app/layout.tsx`, `globals.css`, `page.tsx`;
  `next.config.ts` (Sicherheits-Header: Einbetten in fremde Seiten verboten, `nosniff`,
  Referrer-Policy); externe Dienste Supabase Auth und Datenbank (Frankfurt) sowie Cloudflare
  Turnstile.

## Qualität und Fehlerverhalten

| AC/EC | Bedingung und Erwartung | Was es sicherstellt | Geplanter Nachweis |
| --- | --- | --- | --- |
| AC-6 | 5 Fehlversuche je E-Mail in 15 Min → 15 Min gesperrt, auch bei 20 gleichzeitigen Anfragen | Zähler im Server; Versuche je Adresse laufen nacheinander, je IP-Adresse belegen auch laufende Versuche die Grenze | Unit-Tests mit Zeit als Eingabe; `/qa`: im Browser 6 Anmeldungen mit falschem Passwort |
| AC-7 | Aufruf ohne gültiges CAPTCHA-Token, auch direkt bei Supabase | Supabase prüft jedes Token selbst bei Cloudflare | `/qa`: Aufruf direkt an Supabase (Registrierung und Anmeldung) ohne Token wird abgelehnt |
| AC-14 | Konto B oder ein Unangemeldeter liest oder ändert die Zeile von Konto A direkt bei Supabase | Row Level Security auf `firmendaten` | `/qa`: Abfrage als Konto B und anonym → keine Zeilen, keine Änderung |
| EC-1 | Doppeltes Absenden | Knopf gesperrt; Supabase lässt je E-Mail nur ein Konto zu | Test der Action mit zweitem Aufruf; manuell |
| EC-3 | Supabase pausiert oder nicht erreichbar | Zeitlimit 10 Sekunden, Meldung mit „Erneut versuchen“, kein automatischer Neuversuch | Test der Action mit nachgebildetem Ausfall |

**Fehlerarten an den Actions:**

- **Erwartete Ablehnung:** Die Actions geben ein Ergebnis mit Code und Meldung zurück, nie eine
  Ausnahme. Texte ohne direkte Anrede:
  - `eingabe_ungueltig`: Feldfehler unter jedem betroffenen Feld; die Eingaben bleiben stehen.
  - `anmeldung_fehlgeschlagen`: „E-Mail-Adresse oder Passwort ist falsch.“ Gleich für unbekannte
    Adresse und falsches Passwort (AC-5).
  - `gesperrt`: „Zu viele Fehlversuche. Erneuter Versuch in X Minuten möglich.“ (AC-6)
  - `registrierung_nicht_moeglich`: „Registrierung nicht möglich.“ mit Link „Zur Anmeldung“ (AC-3)
  - `captcha_ungueltig`: „Die Sicherheitsprüfung ist abgelaufen oder fehlgeschlagen. Bitte erneut
    bestätigen.“ Das Turnstile-Feld lädt neu (EC-4).
  - `dienst_nicht_erreichbar`: „Der Dienst ist gerade nicht erreichbar. Bitte gleich erneut
    versuchen.“ mit Knopf „Erneut versuchen“ (EC-3).
- **Nicht angemeldet:** Seiten und Actions leiten auf `/anmelden`; beim Speichern wird nichts
  geschrieben (EC-5).
- **Unerwarteter Fehler:** `src/app/error.tsx` zeigt „Etwas ist schiefgelaufen.“ mit „Erneut
  versuchen“. Der Server protokolliert den Fehler einmal mit Fehlercode, nie mit E-Mail, Passwort
  oder Token.

## Datenmodell

**Firmendaten** (Tabelle `firmendaten`, Supabase in Frankfurt), eine Zeile je Konto:

- Konto — Pflicht, eindeutig, verweist auf den Supabase-Auth-Nutzer; wird mit dem Konto gelöscht
- Firmenname — Text, max. 100
- Straße und Hausnummer — Text, max. 100
- PLZ — Text, max. 10; bei Land DE genau 5 Ziffern, sonst 2–10 Zeichen aus Buchstaben, Ziffern,
  Leerzeichen, Bindestrich
- Ort — Text, max. 60
- Land — Ländercode nach ISO 3166-1 (zwei Buchstaben) aus der Länderliste: EU-Staaten, Schweiz,
  Liechtenstein, Norwegen, Island, Vereinigtes Königreich. Das Formular schlägt DE vor.
- Steuernummer — Text, max. 20; 10–13 Ziffern, dazu „/“ und Leerzeichen erlaubt
- USt-IdNr. — Text, max. 14, gespeichert in Großbuchstaben ohne Leerzeichen; Präfix eines
  EU-Staats (Griechenland „EL“); bei DE genau 9 Ziffern, sonst 2–12 Buchstaben oder Ziffern
- IBAN — Text, max. 34, gespeichert in Großbuchstaben ohne Leerzeichen (EC-7); Prüfziffer gültig
  (Modulo 97), bei DE genau 22 Zeichen; Anzeige in Vierergruppen
- BIC — optional; 8 oder 11 Zeichen
- Name der Bank — optional, Text, max. 70
- Telefon — optional, Text, max. 30; Ziffern, Leerzeichen und `+ - / ( )`
- Kontakt-E-Mail — optional, max. 254, gültiges Format
- Fußzeile — optional, Text, max. 500, mehrzeilig
- Angelegt am, Geändert am — Zeitstempel, automatisch

Bei der Registrierung legt die Datenbank die Zeile mit leeren Angaben an. Gespeichert wird nur ein
vollständiger, gültiger Stand (AC-11, AC-12): Firmenname, Straße, PLZ, Ort, Land, Steuernummer oder
USt-IdNr., IBAN. Leere freiwillige Felder werden als „keine Angabe“ gespeichert, nicht als leerer
Text. Die Datenbank prüft die Höchstlängen; die Formate prüft das Schema im Browser und auf dem
Server.

- **Zugriff:** Nur das eigene Konto liest und ändert seine Zeile, und die Zuordnung zum Konto lässt
  sich nicht ändern. Anlegen nur durch die Datenbank bei der Registrierung, Löschen nur zusammen mit
  dem Konto. Unangemeldete sehen nichts.
- **Aufbewahrt:** bis das Konto gelöscht wird (in Version 1 nur durch den Entwickler im Dashboard).

**Anmeldeversuche** (nur im Arbeitsspeicher des Servers, keine Tabelle):

- Zwei Zähler: je E-Mail-Adresse (normalisiert) und je IP-Adresse (letzter Eintrag aus
  `x-forwarded-for`, sonst „unbekannt“; siehe Ausnahme SEC-04 zur IP-Adresse)
- Versuche derselben E-Mail-Adresse laufen nacheinander: Der nächste wird erst geprüft, wenn der
  vorige abgeschlossen ist. Höchstens 20 sind gleichzeitig angestellt; weitere erhalten
  `zu_viele_anfragen`.
- Je Versuch: Kennung, Zeitpunkt, Zustand (offen oder fehlgeschlagen)
- **Sperrregel:** Gesperrt ist eine Adresse, wenn unter ihren letzten 5 Versuchen der älteste
  höchstens 15 Minuten vor dem jüngsten liegt; gesperrt bis zum jüngsten plus 15 Minuten. Für die
  E-Mail-Adresse zählen offene und fehlgeschlagene Versuche (offen gibt es dort beim Prüfen nie, weil
  die Warteschlange je Adresse nacheinander arbeitet). Für die IP-Adresse gilt dieselbe Regel mit
  20 Versuchen; die 15-Minuten-Sperre entsteht aber **nur aus fehlgeschlagenen** Versuchen (BUG-2).
  Beide Sperren zeigen dieselbe Meldung.
- **Laufende Versuche je IP-Adresse:** Ergeben laufende und fehlgeschlagene Versuche zusammen 20,
  wird jeder weitere nur kurz mit `zu_viele_anfragen` abgelehnt (BUG-6). So kommen auch
  gleichzeitige Anfragen nicht an der Grenze vorbei.
- Ein erfolgreicher Versuch entfernt sich selbst und die Fehlversuche seiner E-Mail-Adresse. Neutrale
  Versuche (CAPTCHA ungültig, Dienst nicht erreichbar) entfernen sich selbst. Fehlgeschlagene werden
  nach 30 Minuten verworfen.
- Die Sperre gilt für jede eingegebene Adresse, auch ohne Konto. So verrät sie nicht, ob es ein
  Konto gibt.
- Bei einem Neustart des Servers gehen die Zähler verloren.

## Verhalten und Zugriff

- **Registrieren:** ohne Anmeldung. Eingaben prüfen → Supabase prüft CAPTCHA-Token und legt das
  Konto an (ohne E-Mail-Bestätigung sofort mit Sitzung) → die Datenbank legt leere Firmendaten an →
  Weiterleitung auf `/firmendaten`. Abgelehnt: ungültige Eingaben, Token ungültig, Adresse vergeben.
- **Anmelden:** ohne Anmeldung. Eingaben prüfen → je Adresse anstellen → Sperre und laufende Versuche prüfen, Versuch als „offen“ zählen →
  Supabase prüft Token und Passwort → Versuch abschließen → Weiterleitung auf `/`.
- **Abmelden:** angemeldet. Sitzung beenden → Weiterleitung auf `/anmelden`.
- **Firmendaten lesen:** nur die eigene Zeile.
- **Firmendaten speichern:** nur die eigene Zeile und nur vollständig und gültig. Der Server prüft
  erneut und überschreibt alle Felder; der zuletzt gespeicherte Stand gilt (EC-6).
- **Proxy:** frischt bei jeder Anfrage außer statischen Dateien die Sitzung auf. Ohne Sitzung führt
  alles außer `/anmelden` und `/registrieren` auf `/anmelden` (AC-8). Mit Sitzung führen
  `/anmelden` und `/registrieren` auf `/` (AC-9).
- **Startseite `/`** (vorläufig bis PROJ-2): angemeldet → `/firmendaten`, sonst → `/anmelden`.

Abgelehnt wird: ohne Anmeldung (Weiterleitung), fremde Zeile (Row Level Security: nichts gelesen,
nichts geändert).

## Abhängigkeiten

- `@marsidev/react-turnstile` — bindet das Turnstile-Feld als React-Komponente ein, liefert das
  Token und meldet Fehler und Ablauf.

Bereits vorhanden und genutzt: `@supabase/ssr`, `@supabase/supabase-js`, `zod`, `react-hook-form`,
`@hookform/resolvers`, `sonner`. Supabase CLI 3.4.0 ist auf diesem Mac installiert.

## Einstellungen, die du vornimmst

| Einstellung | Wo | Wann | Wert | Warum | → AC |
| --- | --- | --- | --- | --- | --- |
| E-Mail-Bestätigung aus | Supabase → Authentication → Sign In / Providers → Email → „Confirm email“ | now | aus | sofort angemeldet; der Prüfer kann sich registrieren | AC-1 |
| Mindestlänge Passwort | Supabase → Authentication → Sign In / Providers → Email | now | 10 Zeichen, keine Zeichenregeln | gilt auch bei Aufrufen direkt an Supabase | AC-2 |
| Turnstile-Widget | Cloudflare-Dashboard → Turnstile → Widget hinzufügen | now | Name „Calculum“, Hostname `localhost`, Modus „Managed“ | liefert Site Key und Secret Key | AC-7 |
| CAPTCHA in Supabase | Supabase → Authentication → Attack Protection → Enable CAPTCHA protection | now | Anbieter Turnstile, Secret Key aus dem Widget | Supabase prüft jedes Token selbst | AC-1, AC-4, AC-7 |
| Site Key eintragen | `.env.local` → `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | now | Site Key aus dem Widget | zeigt das Turnstile-Feld im Browser | AC-1, AC-4 |
| Supabase CLI verknüpfen | Terminal: `supabase login`, dann `supabase link --project-ref <ref>` mit dem Datenbank-Passwort | now | — | damit `/build` die Migration einspielen kann | AC-1, AC-14 |
| Proxy setzt die Client-Adresse | Reverse-Proxy auf der NAS → Einstellungen der Weiterleitung | go-live | `X-Forwarded-For` um die Adresse des Aufrufers ergänzen; die App nur über den Proxy erreichbar | ohne Proxy lässt sich die Sperre je IP-Adresse umgehen | AC-6 |
| Hostname der NAS ergänzen | Cloudflare → Turnstile → Widget → Hostnames | go-live | Adresse der App auf der NAS | Turnstile arbeitet nur auf eingetragenen Hostnamen | AC-7 |

Die Rate Limits unter Supabase → Authentication → Rate Limits bleiben auf den Standardwerten.

## Technische Entscheidungen

| Entscheidung | Begründung | Alternative | Nachteil | Datum |
| --- | --- | --- | --- | --- |
| Anmeldung und Registrierung als Server Actions | Formulare senden per POST, Zugangsdaten nie in der Adresse; nur so kann Calculum die Versuche selbst zählen | Anmeldung direkt im Browser | Alle Anmeldungen kommen bei Supabase von derselben Server-Adresse; dessen IP-Grenze gilt dann für alle gemeinsam | 2026-12-17 |
| Fehlversuche im Arbeitsspeicher des Servers zählen | Kein Generalschlüssel in der App; der Prüfer braucht nur öffentliche Werte; kein weiteres Konto; Daten höchstens 30 Minuten und nirgends gespeichert | Supabase-Tabelle mit Secret Key; Upstash Redis; Supabase-Hook „Password Verification Attempt“ (erst ab Team-Tarif) | Zähler gehen beim Neustart verloren; funktioniert nur mit genau einer Server-Instanz (lokal und NAS) | 2026-12-17 |
| Versuche je E-Mail-Adresse nacheinander; in die Sperre zählen nur abgeschlossene Fehlversuche (ersetzt „Versuch zählt schon vor der Passwortprüfung“, BUG-2) | Anfragen ohne gültiges CAPTCHA lösen keine 15-Minuten-Sperre aus; auch 20 gleichzeitige Anfragen ergeben höchstens 5 Passwortprüfungen | Offene Versuche mitzählen (vorher); nur die Meldung ändern | Bei vielen Anfragen für eine Adresse dauert die Anmeldung länger; ab 20 angestellten Versuchen „Zu viele Anfragen“ (Ausnahme SEC-04, kurze Blockaden) | 2026-12-17 |
| Je IP-Adresse belegen auch laufende Versuche die Grenze, mit kurzer Ablehnung statt Sperrzeit (BUG-6) | Gleichzeitige Anfragen ergeben höchstens 20 Passwortprüfungen je Quelle | nur Fehlversuche zählen (Grenze umgehbar); laufende in die Sperrzeit zählen (BUG-2) | Wer die Quelle flutet, blockiert sie, solange er flutet (Ausnahme SEC-04) | 2026-12-17 |
| Zusätzlich 20 Fehlversuche je IP-Adresse in 15 Minuten | Schützt gegen ein Passwort, das an vielen Konten probiert wird (SEC-04) | nur je E-Mail | Ohne vorgeschalteten Proxy lässt sich die IP fälschen; die Sperre je E-Mail und das CAPTCHA gelten trotzdem | 2026-12-17 |
| CAPTCHA prüft Supabase, nicht Calculum | Greift auch bei Aufrufen an Calculum vorbei (AC-7); kein Secret in der App | Prüfung in der Server Action | Ein Ausfall von Cloudflare blockiert Registrierung und Anmeldung | 2026-12-17 |
| Firmendaten-Zeile per Datenbank-Trigger | Konto und Firmendaten entstehen gemeinsam oder gar nicht (AC-1) | Anlegen in der Action nach der Registrierung | Logik in der Datenbank statt im App-Code | 2026-12-17 |
| Row Level Security: nur eigene Zeile lesen und ändern, kein Anlegen oder Löschen durch Nutzer | Schützt auch bei direkten Aufrufen (AC-14, ADR-002) | Prüfung nur im App-Code | — | 2026-12-17 |
| „Vollständig“ wird berechnet, nicht gespeichert | Eine Regel für Formular, Hinweisleiste (PROJ-2) und Ausstellen (PROJ-4) | Spalte „vollständig“ | Jeder Aufrufer lädt die Firmendaten | 2026-12-17 |
| Formatprüfungen in `src/lib/formate/` | PROJ-3 braucht USt-IdNr. und Länderliste für Kunden | im Feature-Ordner | — | 2026-12-17 |
| Doppelte Anmeldeprüfung: Proxy und jede Seite oder Action | Der Proxy allein schützt Actions nicht; das Layout wird beim Seitenwechsel nicht neu geprüft | nur Proxy | etwas mehr Aufrufe | 2026-12-17 |
| Zeitlimit 10 Sekunden für Supabase-Aufrufe | Ein pausiertes Projekt soll eine Meldung zeigen statt hängen (EC-3) | Standard ohne Grenze | Sehr langsame Antworten brechen ab | 2026-12-17 |
| Design-Tokens, Schriften und Sprache `de` schon in PROJ-1 | Die ersten Seiten sollen dem Design-System folgen | erst mit PROJ-2 | Hell/Dunkel-Umschalter erst mit PROJ-2 | 2026-12-17 |
| Sicherheits-Header in `next.config.ts` | Anmeldeformular darf nicht in fremde Seiten eingebettet werden (SEC-06) | erst beim Deploy | — | 2026-12-17 |
| Oberflächentexte ohne direkte Anrede | Kein Wechsel zwischen „du“ und „Sie“ | „Sie“ oder „du“ | etwas sachlicher | 2026-12-17 |
| Deutsche Fachbegriffe im Code | siehe ADR-005 | — | — | 2026-12-17 |

## Ausnahme SEC-04 (Sperre je Konto bei direkten Aufrufen)

- **Kontrolle:** SEC-04, Sperre je Konto
- **Umfang:** Anmeldeaufrufe, die Calculum umgehen und direkt an Supabase gehen
- **Grund:** Der dafür nötige Supabase-Hook „Password Verification Attempt“ ist erst ab dem
  Team-Tarif verfügbar.
- **Genehmigt von:** Eric, mit der Freigabe dieses Designs am 2026-12-17
- **Ausgleich:** Supabase verlangt auch dort je Versuch ein gültiges CAPTCHA und begrenzt die
  Versuche je IP-Adresse.
- **Neu bewerten:** bei einem Tarif mit dem Hook, bei echten Kunden oder beim Umzug auf ein selbst
  gehostetes Supabase.

## Ausnahme SEC-04 (Sperre je IP-Adresse ohne Proxy)

- **Kontrolle:** SEC-04, Drosselung je Quelle
- **Umfang:** Betrieb ohne vorgeschalteten Proxy (lokal, auch während der Prüfung). Die App kennt
  dann die Client-Adresse nicht; wer `X-Forwarded-For` selbst setzt, umgeht die Grenze von 20
  Fehlversuchen (BUG-3).
- **Grund:** Server Actions bekommen die Adresse der Verbindung nicht; verlässlich kann sie nur ein
  Proxy eintragen.
- **Genehmigt von:** Eric am 2026-12-17 in `/build`
- **Ausgleich:** Die Sperre je E-Mail-Adresse, das CAPTCHA je Versuch und Supabases Grenze je IP
  gelten unverändert.
- **Neu bewerten:** beim go-live auf der NAS (Proxy einrichten und prüfen), spätestens wenn die App
  aus dem Internet erreichbar wird.

## Ausnahme SEC-04 (kurze Blockaden vor der CAPTCHA-Prüfung)

- **Kontrolle:** SEC-04, Drosselung je Konto und je Quelle (Nebenwirkung der Grenzen)
- **Umfang:** Zwei Grenzen greifen, bevor Supabase das CAPTCHA geprüft hat: höchstens 20 angestellte
  Versuche je E-Mail-Adresse und höchstens 20 laufende oder fehlgeschlagene je IP-Adresse. Wer
  laufend so viele Anfragen schickt, auch ohne gültiges CAPTCHA, lässt echte Anmeldungen für diese
  Adresse oder von dieser Quelle mit „Zu viele Anfragen“ scheitern, **so lange der Angriff läuft**.
  Ohne Proxy kann der Angreifer die Quelle frei wählen. Daraus entsteht keine 15-Minuten-Sperre,
  kein Zugriff und kein Datenabfluss.
- **Grund:** Supabase prüft das CAPTCHA erst zusammen mit dem Passwort. Calculum muss vorher
  entscheiden, ob es den Versuch annimmt; ohne Grenze wären die Sperren durch Gleichzeitigkeit
  umgehbar. Eine eigene CAPTCHA-Prüfung in der App wäre ein Umbau: Ein Turnstile-Token gilt nur
  einmal, Supabase könnte es danach nicht mehr prüfen (AC-7).
- **Genehmigt von:** Eric am 2026-12-17, nach dem Befund in `/qa` (BUG-2)
- **Ausgleich:** CAPTCHA je Passwortprüfung; die 15-Minuten-Sperren entstehen nur aus echten
  Fehlversuchen; die Blockade endet mit dem Angriff.
- **Neu bewerten:** beim go-live auf der NAS (Drosselung am Reverse-Proxy prüfen), spätestens wenn
  die App aus dem Internet erreichbar wird, und bei echten Kunden.

## Offene Fragen

- Keine

## Umsetzungsnotizen (`/build`, 2026-12-17)

Abweichungen und Ergänzungen zum Design:

- **Proxy und Server Actions:** Der Proxy leitet POST-Aufrufe von Server Actions (Kopfzeile
  `next-action`) nicht um, weil der Browser eine Umleitung an dieser Stelle nicht verarbeiten kann.
  Jede geschützte Action prüft die Anmeldung selbst und leitet auf `/anmelden` (EC-5, am laufenden
  Server geprüft).
- `supabase init` erzeugt mit der installierten CLI `supabase/config.jsonc` statt `config.toml`.
  Dort steht nur die Passwort-Mindestlänge 10; das Cloud-Projekt liest die Datei nicht.
- Zusätzliche Module: `konto/zugangs-formular.tsx` (gemeinsames Formular für beide Seiten),
  `components/formular/feld-fehler.tsx`, `firmendaten/loading.tsx`, `firmendaten.actions.test.ts`.
- Zusätzlicher Ergebniscode `zu_viele_anfragen` für Supabases Grenze (HTTP 429).
- `components/ui/button.tsx`: Hover- und Aktivfarbe der Hauptaktion nach Design-System.
- Dunkle Farb-Tokens und Logo sind angelegt, werden aber erst mit dem Umschalter aus PROJ-2 aktiv.
- HSTS ist noch nicht gesetzt; das entscheidet der Betrieb mit HTTPS (go-live).
- **BUG-2 und BUG-6:** Die 15-Minuten-Sperre je IP-Adresse entsteht nur aus Fehlversuchen; laufende
  Versuche begrenzen die Quelle nur kurz (`anmeldesperre.ts`, Tests „… nie 15 Minuten (BUG-2)“ und
  „… einer IP nur 20 (BUG-6)“). Die verbleibenden kurzen Blockaden sind als Ausnahme SEC-04
  genehmigt.
