# PROJ-2 — Technisches Design: App-Rahmen & Navigation

> Das technische Design (das WIE) zu `spec.md`. Zwei Leser: Eric (gibt frei) und `/build` (baut
> danach). Kein Code, aber so genau, dass nichts geraten werden muss.
> Owner: `/architecture`. Der Status steht nur in `features/INDEX.md`.

## Komponentenstruktur

```
Wurzel (alle Seiten)
+-- Darstellungs-Skript im <head>: setzt Hell/Dunkel vor dem ersten Zeichnen (AC-12, AC-13)
+-- Darstellungs-Anbieter: hält die Wahl, folgt bei „System“ dem Gerät
+-- Toasts unten rechts, in der gewählten Darstellung

Geschützter Bereich  (Rahmen, ersetzt den vorläufigen Rahmen aus PROJ-1)
+-- Sprunglink „Zum Inhalt springen“ (erstes Tab-Ziel, nur bei Fokus sichtbar)
+-- Seitenleiste (ab 768 px fest sichtbar, darunter als Schublade von links)
|   +-- Kopf: Logo mit „Calculum“, verlinkt auf die Startseite
|   +-- Bereiche: Rechnungen · Kunden · Firmendaten (Symbol + Text, aktiver Eintrag hervorgehoben)
|   +-- Fuß: Kontomenü-Knopf (E-Mail, gekürzt, mit Pfeil)
|       +-- Menü: E-Mail · Darstellung (System / Hell / Dunkel, Auswahlpunkt) · Abmelden
+-- Inhaltsbereich
    +-- Mobile Leiste (nur unter 768 px): kleines Logo, Knopf „Navigation öffnen“
    +-- Hauptinhalt (Sprungziel)
        +-- /rechnungen  Platzhalter
        |   +-- Hinweisleiste (nur bei unvollständigen Firmendaten)
        |   +-- Seitenkopf „Rechnungen“ + ein Satz
        |   +-- Leerer Zustand: Symbol + „Rechnungen schreiben ist noch nicht verfügbar.“
        +-- /kunden  Platzhalter
        |   +-- Hinweisleiste (wie oben)
        |   +-- Seitenkopf „Kunden“ + ein Satz
        |   +-- Leerer Zustand: Symbol + „Die Kundenverwaltung ist noch nicht verfügbar.“
        +-- /firmendaten  (PROJ-1, ohne Hinweisleiste; Seitenkopf über die gemeinsame Komponente)
        +-- Fehleranzeige im Rahmen: Klartext + „Erneut versuchen“, Navigation bleibt bedienbar

Ohne Rahmen
+-- /  leitet weiter (angemeldet → /rechnungen)
+-- Seite nicht gefunden: Logo, „Seite nicht gefunden“, ein Satz, Link „Zur Startseite“
+-- /anmelden, /registrieren (PROJ-1, unverändert; folgen der gewählten Darstellung)
```

**Texte:**

| Stelle | Text |
| --- | --- |
| Seitenkopf Rechnungen | „Rechnungen“ – „Rechnungen schreiben, ausstellen und drucken.“ |
| Seitenkopf Kunden | „Kunden“ – „Rechnungsempfänger anlegen und ihre USt-IdNr. prüfen.“ |
| Hinweisleiste | „Firmendaten vervollständigen, um Rechnungen auszustellen.“ – Link „Zu den Firmendaten“ |
| Seite nicht gefunden | „Seite nicht gefunden“ – „Diese Adresse gibt es in Calculum nicht.“ – „Zur Startseite“ |
| Fehler im Rahmen | „Die Seite konnte nicht geladen werden.“ – „Erneut versuchen“ |
| Mobile Leiste | Knopf „Navigation öffnen“; die Schublade heißt für Screenreader „Navigation“ |
| Kontomenü | „Darstellung“: „System“, „Hell“, „Dunkel“ · „Abmelden“ |

Symbole (lucide): Rechnungen `FileText`, Kunden `Users`, Firmendaten `Building2`, Abmelden `LogOut`,
Hinweisleiste `TriangleAlert`.

## Code-Struktur

Feature-Ordner `src/features/rahmen/`. Gemeinsam genutzte Bausteine, die spätere Features direkt
verwenden, liegen unter `src/components/rahmen/` und `src/lib/darstellung/`.

| Modul / Pfad | Aufgabe und Schnittstelle | Darf nutzen |
| --- | --- | --- |
| `src/features/rahmen/navigation.rules.ts` | Die drei Bereiche in fester Reihenfolge (Bezeichnung, Pfad). `aktiverBereich(pfad)` → Pfad des Bereichs, zu dem die Adresse gehört (genau gleich oder darunter, z. B. `/rechnungen/…` → Rechnungen), sonst keiner | rein |
| `src/features/rahmen/seitenleiste.tsx` | Client. Seitenleiste mit Logo, Bereichen (Symbol je Bereich, `aria-current="page"` beim aktiven) und Kontomenü im Fuß. Ein gewählter Bereich schließt die mobile Schublade (AC-15) | Navigation-Regeln, Kontomenü, Logo, `ui/sidebar` |
| `src/features/rahmen/kontomenue.tsx` | Client. Knopf mit E-Mail (gekürzt, volle Adresse als Titel) öffnet das Menü: E-Mail als Überschrift, Darstellung als Auswahl mit drei Punkten, Abmelden. Abmelden ruft die vorhandene Action `abmelden` aus PROJ-1, ist gesperrt, solange sie läuft, und zeigt bei einem Fehler die Meldung als Toast (EC-7) | `konto.actions` (`abmelden`), `konto.rules` (Meldung), `lib/darstellung`, `ui/dropdown-menu` |
| `src/features/rahmen/mobile-leiste.tsx` | Client. Nur unter 768 px: kleines Logo und Knopf „Navigation öffnen“, öffnet die Schublade | Logo, `ui/sidebar` |
| `src/features/rahmen/firmendaten-hinweis.tsx` | Server. Lädt die Firmendaten und zeigt die Hinweisleiste, wenn `fehlendePflichtangaben` nicht leer ist (AC-7, AC-8). Läuft in einem eigenen Ladebereich ohne Platzhalter, damit die Seite nicht auf Supabase wartet. Kann nicht geladen werden → nichts anzeigen (EC-2); eine Weiterleitung zur Anmeldung wird durchgereicht | `firmendaten.data` (`firmendatenLaden`), `firmendaten.rules` (`fehlendePflichtangaben`), `ui/alert` |
| `src/components/rahmen/seitenkopf.tsx` | Seitentitel (Überschrift erster Ordnung), ein Satz Erklärung, optional eine Hauptaktion rechts | `ui/` |
| `src/components/rahmen/leerer-zustand.tsx` | Symbol, ein Satz, optional eine Aktion. Für die Platzhalter und später die leeren Listen von PROJ-3 und PROJ-4 | `ui/` |
| `src/lib/darstellung/darstellung.rules.ts` | Die Wahl ist eins von `system`, `hell`, `dunkel`; ein unbekannter oder fehlender Wert gilt als `system`. `aufloesen(wahl, geraetDunkel)` → hell oder dunkel | rein |
| `src/lib/darstellung/darstellung-skript.tsx` | Das Skript für den `<head>` nach der Next.js-Anleitung „Preventing flash before hydration“: liest die Wahl aus dem Browser-Speicher, löst „System“ über die Geräteeinstellung auf und setzt die Klasse `dark` am `<html>`. Fehler beim Lesen des Speichers → wie „System“ (EC-6). Wird so eingebunden, dass React keine Warnung zu Skripten in Komponenten ausgibt (Muster der Anleitung) | Darstellung-Regeln |
| `src/lib/darstellung/darstellung.tsx` | Client. Anbieter und `useDarstellung()` → aktuelle Wahl, aufgelöste Darstellung, `waehlen(wahl)`. `waehlen` setzt die Klasse sofort und speichert unter `calculum-darstellung`; scheitert das Speichern, gilt die Wahl bis zum Neuladen (EC-6). Bei „System“ folgt die Darstellung einem Wechsel der Geräteeinstellung ohne Neuladen. Setzt die Klasse auch nach dem Neuaufbau im Entwicklungsmodus erneut | Darstellung-Regeln |
| `src/components/ui/sonner.tsx` (ändern) | Toasts folgen `useDarstellung()` statt `next-themes` | `lib/darstellung` |
| `src/components/ui/sidebar.tsx` (ändern) | Nur Texte: Titel der mobilen Schublade „Navigation“, Beschreibung „Bereiche und Kontomenü“, Knopf „Navigation öffnen“ | — |
| `src/components/marke/logo.tsx` (ändern) | Zusätzliche Größe „klein“ (halbe Höhe, Name neben dem Bild) für die mobile Leiste | `public/brand/` |
| `src/app/(geschuetzt)/layout.tsx` (ersetzen) | Server. Holt den angemeldeten Nutzer, rendert Sprunglink, Seitenleiste (mit E-Mail), mobile Leiste und Hauptinhalt mit Kennung `inhalt`. Die Seitenleiste ist am Desktop immer offen; die Tastenkombination zum Einklappen hat dort keine Wirkung | `zugang.ts`, Rahmen-Komponenten, `ui/sidebar` |
| `src/app/(geschuetzt)/rechnungen/page.tsx`, `…/kunden/page.tsx` (neu) | Platzhalter: Anmeldung prüfen, Hinweisleiste, Seitenkopf, leerer Zustand; Tab-Titel „Rechnungen“ bzw. „Kunden“ | `zugang.ts`, `rahmen/firmendaten-hinweis`, `components/rahmen/*` |
| `src/app/(geschuetzt)/firmendaten/page.tsx` (ändern) | Seitenkopf über die gemeinsame Komponente; das Formular begrenzt seine Breite selbst, weil der Rahmen breiter wird | `components/rahmen/seitenkopf` |
| `src/app/(geschuetzt)/error.tsx` (neu) | Fehleranzeige innerhalb des Rahmens mit „Erneut versuchen“ (EC-4) | `ui/button` |
| `src/app/not-found.tsx` (neu) | Seite nicht gefunden, ohne Rahmen, HTTP 404 (AC-5) | Logo, `ui/button` |
| `src/app/page.tsx` (ändern) | Angemeldet → `/rechnungen` (AC-4) | `zugang.ts` |
| `src/app/layout.tsx` (ändern) | `<html>` mit unterdrückter Abweichungswarnung, Darstellungs-Skript im `<head>`, Darstellungs-Anbieter um alles; Toaster ohne feste helle Darstellung | `lib/darstellung` |
| `src/features/konto/abmelden-knopf.tsx` (löschen) | Wird nach dem Ersatz des vorläufigen Rahmens nicht mehr genutzt; Abmelden liegt im Kontomenü | — |

## Footprint

- **Code und Tests:** die Module oben. Tests daneben: `navigation.rules.test.ts`,
  `darstellung.rules.test.ts`, `darstellung-skript.test.ts` (Skript in der Browser-Testumgebung:
  gespeicherte Wahl, unbekannter Wert, gesperrter Speicher), `darstellung.test.tsx` (Wahl wechseln,
  Speicher gesperrt, Geräteeinstellung ändert sich), `kontomenue.test.tsx` (Abmelden läuft,
  Abmelden scheitert).
- **Migrationen, Tabellen, Zugriffsregeln:** keine. PROJ-2 liest die Firmendaten nur über
  `firmendatenLaden()` aus PROJ-1 (Row Level Security gilt wie dort).
- **Umgebungsvariablen:** keine.
- **Pakete:** `next-themes` wird entfernt (siehe Technische Entscheidungen). Keine neuen Pakete.
- **Anknüpfungspunkte:** `src/app/layout.tsx`, `src/app/(geschuetzt)/layout.tsx`,
  `src/app/page.tsx`, `src/app/not-found.tsx`; im Browser-Speicher der Schlüssel
  `calculum-darstellung`. Externe Dienste: keine neuen (Supabase wie PROJ-1).

## Qualität und Fehlerverhalten

| AC/EC | Bedingung und Erwartung | Was es sicherstellt | Geplanter Nachweis |
| --- | --- | --- | --- |
| AC-13 | Gewählt „Dunkel“, Seite neu laden: kein kurzes Aufblitzen in Hell | Skript im `<head>` setzt die Klasse vor dem ersten Zeichnen | Test des Skripts; `/qa`: ausgeliefertes HTML enthält das Skript im `<head>`; Sichtprüfung im Browser |
| AC-12 | Ohne Wahl, Gerät auf Dunkel | Skript und Anbieter lösen „System“ über die Geräteeinstellung auf | Tests mit nachgebildeter Geräteeinstellung |
| AC-14, AC-15 | 375, 768, 1440 px | Seitenleiste ab 768 px fest, darunter Schublade; Schließen bei Eintrag, Escape, Tippen daneben | `/qa` und Sichtprüfung im Browser bei den drei Breiten |
| AC-16 | Tastatur ab Seitenanfang | Sprunglink als erstes Element; sichtbarer Fokusring an allen Einträgen | `/qa`: HTML-Reihenfolge; Sichtprüfung mit Tab-Taste |
| EC-2 | Firmendaten nicht ladbar (Supabase pausiert) | Hinweisleiste in eigenem Ladebereich, Fehler → nichts anzeigen | Test oder Nachbildung des Ladefehlers |
| EC-3 | Letzte Pflichtangabe gespeichert, Wechsel zu Rechnungen | Die Hinweisleiste gehört zur Seite, nicht zum Layout; jede Seite wird beim Wechsel auf dem Server neu erzeugt | `/qa`: speichern, wechseln, ohne Neuladen prüfen |
| EC-6 | Browser-Speicher gesperrt | Lesen und Schreiben fangen den Fehler ab | Tests mit gesperrtem Speicher |

**Fehlerarten:**

- **Nicht angemeldet:** Proxy (PROJ-1) leitet jede geschützte Adresse auf `/anmelden`, auch bei
  Wechseln innerhalb der App (EC-1, AC-6). Jede neue Seite ruft zusätzlich
  `angemeldetenNutzerHolen()` auf.
- **Hinweisleiste nicht ladbar (EC-2):** keine Anzeige, kein Toast; `firmendatenLaden()`
  protokolliert den Fehler bereits einmal (ohne persönliche Daten).
- **Seiteninhalt scheitert (EC-4):** `(geschuetzt)/error.tsx` zeigt Klartext und „Erneut
  versuchen“; die Seitenleiste bleibt, weil das Layout nicht betroffen ist. Scheitert das Layout
  selbst (Supabase beim Holen des Nutzers nicht erreichbar), greift die vorhandene Fehlerseite
  ohne Rahmen aus PROJ-1.
- **Abmelden scheitert (EC-7):** Toast mit der Meldung aus PROJ-1 („Der Dienst ist gerade nicht
  erreichbar …“); der Nutzer bleibt angemeldet.

## Datenmodell

Keine neue Tabelle und keine neue Entität (`docs/data-model.md` bleibt unverändert).

**Darstellungswahl** (nur im Browser, je Browser und Gerät):

- Schlüssel `calculum-darstellung` im Browser-Speicher (localStorage)
- Wert: einer von `system`, `hell`, `dunkel`; fehlt er oder ist er unbekannt, gilt `system`
- Kein Bezug zu einer Person, wird nie an den Server geschickt
- **Aufbewahrt:** bis der Nutzer eine andere Wahl trifft oder die Browserdaten löscht

**Firmendaten:** nur gelesen, unverändert aus PROJ-1. Vollständig heißt: `fehlendePflichtangaben`
liefert eine leere Liste.

## Verhalten und Zugriff

PROJ-2 legt keine neuen Server-Operationen an.

- **Seiten Rechnungen und Kunden:** nur angemeldet; zeigen keine Daten außer der Hinweisleiste.
- **Hinweisleiste:** liest nur die eigenen Firmendaten mit der Sitzung des Nutzers.
- **Abmelden:** die vorhandene Action aus PROJ-1.
- **Startseite `/`:** angemeldet → `/rechnungen`. Nach dem Anmelden führt PROJ-1 auf `/` und damit
  weiter auf Rechnungen; nach der Registrierung bleibt das Ziel `/firmendaten` (AC-4).
- **Unbekannte Adresse:** ohne Anmeldung leitet der Proxy auf `/anmelden` (AC-6); angemeldet
  erscheint „Seite nicht gefunden“ (AC-5).

## Abhängigkeiten

- Keine neuen Pakete.
- Entfernt: `next-themes` (nur `sonner.tsx` nutzt es heute).
- Genutzt, schon vorhanden: shadcn `sidebar`, `sheet`, `dropdown-menu`, `alert`, `button`,
  `tooltip`; `lucide-react`.

## Einstellungen, die du vornimmst

Keine.

## Technische Entscheidungen

| Entscheidung | Begründung | Alternative | Nachteil | Datum |
| --- | --- | --- | --- | --- |
| Hell/Dunkel mit einem eigenen kleinen Modul nach der offiziellen Next.js-Anleitung; `next-themes` entfernen | `next-themes` 0.4.6 erzeugt mit React 19 und Next.js 16 in der Browserkonsole den Fehler „Encountered a script tag while rendering React component“ (Issue #385, offen, ohne Antwort des Maintainers). Die Konsole soll fehlerfrei bleiben. Das eigene Modul ist klein und folgt dem Muster der Next.js-Dokumentation | `next-themes` behalten und den Fehler hinnehmen; Ersatzpaket `@wrksz/themes`; `next-themes` patchen | Eigener Code für Speicher, Gerät und Skript, mit eigenen Tests | 2026-12-17 |
| Hinweisleiste gehört zur Seite, nicht zum Layout | Ein Layout wird beim Seitenwechsel nicht neu erzeugt; die Leiste wäre nach dem Speichern der Firmendaten veraltet (EC-3). Auf „Firmendaten“ fehlt sie damit ohne Sonderfall (AC-9) | Leiste im Layout mit Neuladen nach dem Speichern | Jede künftige Seite im Bereich bindet sie selbst ein (steht im Seitenmuster in `docs/app-shell.md`) | 2026-12-17 |
| Hinweisleiste in eigenem Ladebereich ohne Platzhalter | Die Seite erscheint sofort, auch wenn Supabase langsam ist (bis 10 s Zeitlimit) | Seite wartet auf die Firmendaten | Die Leiste kann kurz nach der Seite erscheinen | 2026-12-17 |
| shadcn-Seitenleiste mit fest geöffnetem Zustand am Desktop | Die Komponente bringt Schublade, Escape und Tippen daneben mit (AC-15). Mit dem Modus „nicht einklappbar“ würde sie auf dem Handy keine Schublade zeigen | eigene Seitenleiste; Modus „nicht einklappbar“ | Die Tastenkombination zum Einklappen bleibt registriert, wirkt am Desktop aber nicht | 2026-12-17 |
| Texte der shadcn-Seitenleiste auf Deutsch ändern | Screenreader sollen „Navigation“ statt „Sidebar“ ansagen | eigener Knopf neben der Komponente | Abweichung von der Vorlage beim Aktualisieren der Komponente beachten | 2026-12-17 |
| Abmelden im Kontomenü ruft die Action aus PROJ-1; `abmelden-knopf.tsx` entfällt | Eine Stelle zum Abmelden; der Knopf hätte nach dem Ersatz des vorläufigen Rahmens keine Verwendung | Knopf ins Menü setzen | Kleine Änderung an PROJ-1-Code ohne Verhaltensänderung | 2026-12-17 |
| Rahmen-Bausteine (Seitenkopf, leerer Zustand) unter `src/components/rahmen/` | PROJ-3 und PROJ-4 nutzen sie direkt; gemeinsamer Code darf keine Features importieren | im Feature-Ordner | — | 2026-12-17 |
| Hinweisleiste im Feature `rahmen`, nicht unter `components/` | Sie liest Firmendaten; gemeinsamer Code darf das nicht | im Feature `firmendaten` | Rahmen hängt von Firmendaten ab | 2026-12-17 |
| Startseite leitet auf `/rechnungen`; Anmelde-Action bleibt bei `/` | Ein Ziel für Anmelden, Startseite und Proxy; keine Änderung an PROJ-1 nötig | Anmelde-Action direkt auf `/rechnungen` | Eine zusätzliche Weiterleitung nach dem Anmelden | 2026-12-17 |

## Nachtrag 2026-12-18: Kopfleiste bleibt oben (AC-17)

- `src/features/rahmen/mobile-leiste.tsx` wird unter 768 px fixiert (`sticky top-0`, über dem Inhalt gestapelt). Die Leiste bleibt im Rahmen des geschützten Bereichs; ab 768 px bleibt die Leiste ausgeblendet, die Seitenleiste ist dort ohnehin fest.
- Keine neuen Module, keine Datenänderung, keine neue Abhängigkeit. Der Nachweis ist die Sichtprüfung auf dem iPhone bei `/qa`, weil eine CSS-Eigenschaft in der Testumgebung nicht sinnvoll prüfbar ist.

## Nachtrag 2026-12-18: Kunden-Platzhalter entfällt (PROJ-3)

- Die Seite `src/app/(geschuetzt)/kunden/page.tsx` (Aufgabe T7) ist seit PROJ-3 keine Platzhalterseite mehr. Sie zeigt die Kundenliste. Der Platzhalter bleibt nur für `/rechnungen` bis PROJ-4.
- Rahmen, Navigationseintrag „Kunden“, Seitenkopf-Baustein, `LeererZustand` und Hinweisleiste bleiben unverändert und werden von der neuen Seite genutzt. Keine Änderung am Design des Rahmens.

## Offene Fragen

- Keine
