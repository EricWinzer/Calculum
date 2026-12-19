# PROJ-4 — Technisches Design: Rechnung schreiben

> Das technische Design (das WIE) zu `spec.md`. Zwei Leser: Eric (gibt frei) und `/build` (baut
> danach). Kein Code, aber so genau, dass nichts geraten werden muss.
> Owner: `/architecture`. Der Status steht nur in `features/INDEX.md`.
> Grundlage: ADR-002 (eigener Datenbereich je Konto), ADR-004 (E-Rechnung später, Summen rechnet Calculum),
> ADR-005 (deutsche Fachbegriffe im Code). Rahmen und Seitenmuster: `docs/app-shell.md`.
> Dieses Design legt **neue Zugriffsregeln** fest (Abschnitt „Datenmodell“, Zugriff, und Entscheidung 2). Mit der
> Freigabe des Designs gelten sie als freigegeben (SEC-08).

## Komponentenstruktur

Alle Seiten außer der Druckansicht liegen im Bereich „Rechnungen“ des geschützten Rahmens (PROJ-2). Der Eintrag
in der Navigation bleibt „Rechnungen“ und ist auch auf den Unterseiten aktiv (Regel aus PROJ-2).

```
/rechnungen  (Liste, ersetzt den Platzhalter)
+-- Hinweisleiste (Firmendaten unvollständig, aus PROJ-2)
+-- Seitenkopf „Rechnungen“ + Hauptaktion „Rechnung schreiben“ (nur wenn es Rechnungen gibt)
+-- Tabelle: Rechnungsnummer · Kunde · Rechnungsdatum · Brutto (Zeile ist ein Link zur Rechnung)
+-- Hinweis „Es werden die neuesten 500 Rechnungen angezeigt.“ (nur bei mehr als 500)
+-- Leerer Zustand (keine Rechnung): Symbol, ein Satz, „Rechnung schreiben“
+-- Laden: Skeleton in Tabellenform · Fehler: Klartext + „Erneut versuchen“ (Rahmen aus PROJ-2)

/rechnungen/neu  (Rechnung schreiben)
+-- Hinweisleiste · Seitenkopf „Rechnung schreiben“
+-- Fehlt etwas (Firmendaten unvollständig und/oder kein Kunde)? Dann nur die Karte „Das fehlt noch“
|   mit je einer Zeile und Link („Zu den Firmendaten“ mit den fehlenden Angaben, „Kunde anlegen“); kein Formular (AC-2)
+-- Formular
|   +-- Karte „Rechnung“: Kunde (Auswahl) · Rechnungsdatum · Leistungsdatum · Zahlungsziel in Tagen
|   +-- Karte „Positionen“: je Position Beschreibung · Menge · Einheit · Einzelpreis netto · Steuersatz ·
|   |   Summe netto (nur Anzeige) · „Entfernen“; darunter „Position hinzufügen“
|   +-- Karte „Summen“ (ändert sich beim Tippen): Nettosumme · Umsatzsteuer je Satz · Bruttosumme
|   +-- Meldung bei Fehlern (Klartext, „Erneut versuchen“ nur wo es sinnvoll ist)
|   +-- Knöpfe „Rechnung erstellen“ (zeigt „Erstelle …“, solange die Anfrage läuft) und „Abbrechen“ (Link zur Liste)
+-- Dialog „Rechnung erstellen?“ (Kunde, Bruttosumme, „Danach lässt sich die Rechnung nicht mehr ändern oder
    löschen.“; Knöpfe „Rechnung erstellen“ bzw. „Erstelle …“ und „Zurück zum Formular“)

/rechnungen/[id]  (Rechnung ansehen)
+-- Hinweisleiste · Seitenkopf „Rechnung 20260001“ mit Hauptaktion „Drucken“ (Link zur Druckansicht)
+-- Rechnungsdokument (das weiße Blatt, siehe unten). Kein „Bearbeiten“, kein „Löschen“ (AC-9)

/rechnungen/[id]/druck  (Druckansicht, ohne Rahmen)
+-- Leiste nur am Bildschirm: „Zurück zur Rechnung“ · „Drucken“ (öffnet den Druckdialog des Browsers; dort lässt
|   sich auch als PDF speichern)
+-- Rechnungsdokument
```

**Rechnungsdokument** (eine Komponente für „Rechnung ansehen“ und die Druckansicht, damit beide gleich aussehen).
Reihenfolge von oben nach unten: Rechnungssteller (Firmenname, Straße, PLZ Ort, Steuernummer und/oder USt-IdNr.,
Telefon und E-Mail, soweit eingetragen) · Empfänger (Name, Straße, PLZ Ort, USt-IdNr. **nur wenn vorhanden**, EC-9) ·
„Rechnung“ mit Rechnungsnummer, Rechnungsdatum, Leistungsdatum, „Fällig am“ · Positionstabelle (Pos., Beschreibung,
Menge, Einheit, Einzelpreis, USt-Satz, Summe netto) · Summen (Nettosumme, je Steuersatz eine Zeile „Umsatzsteuer
19 % auf 100,00 €“ mit Betrag, Bruttosumme) · Bankverbindung (IBAN in Vierergruppen, BIC, Bankname, soweit
eingetragen) · Fußzeile (Freitext, Zeilenumbrüche bleiben). Das Land steht nur, wenn es nicht Deutschland ist.
Alle Angaben stammen aus der **Kopie auf der Rechnung**, nie aus dem aktuellen Kunden oder den aktuellen Firmendaten
(AC-8).

- **Immer ein weißes Blatt:** Das Dokument hat feste Farben (weißer Grund, dunkle Schrift), unabhängig von
  Hell/Dunkel. Es ist die einzige Stelle, die nicht die Farbwerte aus `docs/design-system.md` nutzt, weil Papier
  nicht dunkel wird. Rechnungsnummer und IBAN in JetBrains Mono, Beträge rechtsbündig mit `tabular-nums`.
- **DIN A4 (AC-10):** Die Druckansicht setzt Seitengröße A4 und Ränder in ihrem eigenen Layout (nicht in `globals.css`).
  Der Tabellenkopf wiederholt sich auf jeder Seite, eine Zeile und der Summenblock werden nicht zerschnitten. Die
  Fußzeile steht am Ende des Dokuments, nicht fest am Seitenrand. Am Bildschirm ist das Blatt höchstens so breit wie A4;
  unter 768 px läuft die Positionstabelle in einem eigenen waagerechten Rollbereich.
- **Lange Texte (EC-8):** Beschreibung, Name und Anschrift brechen um (auch ohne Leerzeichen); in der Liste wird
  der Kundenname mit „…“ gekürzt und steht vollständig im Tooltip.
- **Beträge** im deutschen Format `1.234,56 €`, Mengen mit höchstens drei Nachkommastellen ohne überflüssige Nullen
  (`1,5`), Daten als `18.12.2026`. Daten sind reine Kalendertage ohne Uhrzeit und werden ohne Zeitzonen-Umrechnung
  formatiert.

Eine fremde oder nicht vorhandene Rechnung (auch eine ungültige Kennung) zeigt „Seite nicht gefunden“ (AC-12), ohne
Unterschied, ob es sie gibt.

## Code-Struktur

Implementierung unter `src/features/rechnungen/` (Regel aus `docs/stacks/framework-nextjs.md`). Die Routen-Dateien
binden sie nur ein. Die Druckansicht liegt in einer eigenen Routengruppe `src/app/(druck)/`, damit sie nicht im Rahmen
von `(geschuetzt)` erscheint; ihr Layout prüft die Anmeldung selbst, wie das Layout des Rahmens.

| Modul / Pfad | Aufgabe und Schnittstelle | Darf nutzen |
| --- | --- | --- |
| `src/features/rechnungen/rechnung.rules.ts` | Reine Regeln: Zahlen aus Text lesen (siehe Entscheidung 5), `zeilensumme(menge, preis)`, `summenBerechnen(positionen)` → Nettosumme, Steuer je Satz, Brutto, Grenzprüfung (EC-7), `faelligAm(datum, tage)`, Anzeigeformate (Euro, Menge, Datum), `heuteInBerlin(jetzt)`, Meldungstexte je Fehlercode. Rechnet nur mit ganzen Zahlen | rein |
| `src/features/rechnungen/rechnung.schema.ts` | Eingabe des Formulars: Kunde (Kennung), die drei Angaben zur Rechnung, 1 bis 50 Positionen; Normalisierung (Leerzeichen am Rand entfernen), alle Fehler auf einmal, Meldungen je Feld. Gilt im Browser und auf dem Server | Zod, `rechnung.rules.ts` |
| `src/features/rechnungen/rechnungen.data.ts` | Server-only. Mit der Sitzung des Nutzers: `rechnungenListe()`, `rechnungLaden(id)` (Rechnung mit Positionen und Steuerzeilen), `kundenFuerAuswahl()` (nur Kennung, Name, Ort), `rechnungAusstellen(eingabe, absendekennung)` (ruft die Datenbankfunktion, übersetzt deren Antwort) | `src/lib/supabase/server.ts`, `src/lib/auth/zugang.ts`, `sortiereKunden` aus `kunden.rules.ts` |
| `src/features/rechnungen/rechnungen.actions.ts` | Server Action `rechnungErstellen(eingabe, absendekennung)`: prüft Anmeldung, validiert erneut, berechnet die Summen zur Grenzprüfung, ruft Data. Ergebnis immer ein Ergebnisobjekt mit Code und Meldung | Schema, Regeln, Data, `zugang.ts` |
| `src/features/rechnungen/rechnungen-liste.tsx` | Tabelle der Rechnungen und leerer Zustand (Server-Komponente, keine Interaktion) | Regeln, UI |
| `src/features/rechnungen/rechnung-formular.tsx` | Client: Formular (react-hook-form mit dem Schema), vergibt beim Öffnen die Absendekennung, ruft die Action, bei Erfolg Hinweis und Weiterleitung auf die Rechnung | Actions, Schema, Regeln, UI |
| `src/features/rechnungen/positionen-editor.tsx` | Client: Zeilen der Positionen (Feldliste), „Position hinzufügen“ und „Entfernen“, Summe je Position | Regeln, UI |
| `src/features/rechnungen/summen-vorschau.tsx` | Karte „Summen“ aus den eingegebenen Positionen | Regeln, UI |
| `src/features/rechnungen/rechnung-erstellen-dialog.tsx` | Client: Bestätigungsdialog | `alert-dialog` |
| `src/features/rechnungen/voraussetzungen.tsx` | Karte „Das fehlt noch“ (AC-2) | `fehlendePflichtangaben`, UI |
| `src/features/rechnungen/rechnung-dokument.tsx` | Das Rechnungsdokument, rein darstellend | Regeln, `src/lib/formate/` (Länder, IBAN) |
| `src/features/rechnungen/druck-leiste.tsx` | Client: „Zurück zur Rechnung“ und „Drucken“, am Papier ausgeblendet | UI |
| `src/app/(geschuetzt)/rechnungen/page.tsx` (ersetzt den Platzhalter), `loading.tsx`, `neu/page.tsx`, `[id]/page.tsx`, `[id]/loading.tsx` | Seiten wie in der Komponentenstruktur. `neu/page.tsx` lädt Firmendaten (`firmendatenLaden`, `fehlendePflichtangaben` aus PROJ-1) und Kunden, bestimmt „heute“ und entscheidet zwischen Formular und „Das fehlt noch“ | Feature-Komponenten, Data |
| `src/app/(druck)/layout.tsx`, `src/app/(druck)/rechnungen/[id]/druck/page.tsx` | Anmeldung prüfen, A4-Stil, Dokument zeigen. Ohne Rahmen und ohne Hinweisleiste | Data, Dokument, Druck-Leiste |

Der bestehende `src/app/(geschuetzt)/error.tsx` fängt Ladefehler ab (Muster aus PROJ-2). Das Erstellen läuft nur über die
Server Action, nie über eine eigene API-Route. Es gibt keine Aktion zum Ändern oder Löschen.

## Footprint

- **Code und Tests:** die Module oben. Tests daneben: `rechnung.rules.test.ts` (Rechenvektoren, Grenzen, Fälligkeit,
  Formate), `rechnung.schema.test.ts`, `rechnungen.data.test.ts` (Supabase nachgebildet: Übersetzung der Antwort der
  Datenbankfunktion), `rechnungen.actions.test.ts`, `rechnung-formular.test.tsx` (Summen beim Tippen, Grenzen bei
  Positionen, Prüfung, Dialog, „Erneut versuchen“ mit derselben Absendekennung), `rechnungen-liste.test.tsx`,
  `rechnung-dokument.test.tsx` (EC-9, freiwillige Angaben fehlen), `voraussetzungen.test.tsx`. Die Datenbankfunktion
  selbst belegt `/qa` mit direkten Aufrufen (siehe Qualität).
- **Migrationen, Tabellen, Zugriffsregeln:** eine Migration `supabase/migrations/<zeit>_rechnungen.sql` mit den Tabellen
  `rechnungen`, `rechnungspositionen` und `rechnungssteuern`, Row Level Security (nur Lesen), Spaltenrechten,
  Wertlisten und Grenzen, berechneten Spalten, dem nicht öffentlichen Schema `private` mit der Funktion
  `rechnung_ausstellen` (erhöhte Rechte) und der öffentlichen Durchreiche gleichen Namens (Rechte des Aufrufers).
- **Umgebungsvariablen:** keine neuen.
- **Pakete:** keine neuen. Genutzt werden `src/components/ui/` (table, select, input, field, card, button, alert,
  alert-dialog, skeleton), `react-hook-form` (Feldliste), `zod`, `sonner`; Rechnen mit dem in JavaScript eingebauten
  `BigInt`.
- **Anknüpfungspunkte:** Navigation unverändert (Eintrag „Rechnungen“ besteht); Seitenmuster und Hinweisleiste aus PROJ-2;
  Firmendaten und deren Pflichtangaben aus PROJ-1 (`firmendaten.data.ts`, `firmendaten.rules.ts`); Kunden aus PROJ-3
  (Tabelle `kunden`, `sortiereKunden`); `src/lib/formate/` (Länder, IBAN); `docs/app-shell.md` bekommt zwei Zeilen (neu,
  ansehen). Kein externer Dienst.

## Qualität und Fehlerverhalten

| AC/EC | Bedingung und Erwartung | Was es sicherstellt | Geplanter Nachweis |
| --- | --- | --- | --- |
| AC-5, AC-7, EC-6 | Jede Eingabe im erlaubten Bereich ergibt Zeilensummen, Steuern und Brutto auf den Cent, 0,005 wird 0,01 | Gerechnet wird nur mit ganzen Zahlen (Menge in Tausendsteln, Preis in Cent); im Browser, in der Action und in der Datenbank (exakte Dezimalzahlen, nie Gleitkomma) gilt dieselbe Regel; gespeichert werden die Werte der Datenbank | Unit-Test mit festen Rechenvektoren (unten); `/qa`: dieselben Vektoren über die Datenbankfunktion mit einem Testkonto, gespeicherte Summen mit dem Soll vergleichen |
| AC-7, EC-5 | Nummer JJJJNNNN, Jahr aus dem Rechnungsdatum, je Konto und Jahr ab 0001 | Laufnummer = höchste Laufnummer des Kontos in diesem Jahr plus 1, berechnet in der Datenbankfunktion; je Konto eindeutig | Unit-Test des Formats; `/qa`: Rechnungen aus zwei Jahren, Nummern prüfen |
| EC-1 | Zwei gleichzeitige Erstellungen eines Kontos: aufeinanderfolgende Nummern, keine doppelte, keine Lücke | Die Funktion sperrt zuerst die Firmendaten-Zeile des Kontos; gleichzeitige Aufträge laufen dadurch nacheinander. Rückhalt: Nummer je Konto eindeutig | `/qa`: fünf gleichzeitige Aufrufe mit verschiedenen Absendekennungen für ein Testkonto, Nummern lückenlos |
| EC-2 | Doppelklick oder erneutes Absenden: genau eine Rechnung | Knopf und Dialog sind gesperrt, solange die Anfrage läuft; die **Absendekennung** gilt je Konto nur einmal, eine zweite Anfrage mit derselben Kennung liefert die vorhandene Rechnung | Test der Action mit zweitem Aufruf; `/qa`: Doppelklick im Browser und zwei gleichzeitige Aufrufe mit derselben Kennung |
| EC-3 | Speichern scheitert oder die Antwort geht verloren: Meldung mit „Erneut versuchen“, Eingaben bleiben, keine Nummer verbraucht | Alles in einer Transaktion: bei Abbruch bleibt nichts zurück, und die nächste Nummer ergibt sich aus den gespeicherten Rechnungen, nicht aus einem Zähler. Das Wiederholen sendet dieselbe Absendekennung: ist die Rechnung doch entstanden, öffnet sich diese | Test der Action mit gescheitertem Aufruf; Formular-Test (Eingaben bleiben); `/qa`: abgelehnte Anfrage, danach Nummer ohne Lücke |
| EC-4 | Kunde gelöscht oder Firmendaten unvollständig, bevor abgesendet wird: nichts gespeichert, Grund sichtbar | Die Funktion liest Firmendaten und Kunden erst beim Absenden, innerhalb der Transaktion, und sperrt den Kunden gegen gleichzeitiges Löschen | Test der Action mit beiden Antworten; `/qa`: zweiter Tab |
| EC-7 | Grenzen: Preis 999.999,99 €, Menge 99.999,999, Brutto 99.999.999,99 € | Prüfung im Schema (Feld markiert), nochmals in der Funktion; die Spaltentypen halten die Grenzen zusätzlich | Unit-Test an und über jeder Grenze; `/qa`: Aufruf über der Grenze direkt bei der Datenbank |
| AC-9 | Rechnung lässt sich über Adresse oder Datenbank weder ändern noch löschen | Nutzer haben auf allen drei Tabellen nur das Recht „lesen“; Anlegen geht nur über die Funktion | `/qa`: Ändern, Löschen und Anlegen mit dem Nutzerschlüssel direkt bei Supabase wird abgelehnt |
| AC-11 | Kunde mit Rechnung nicht löschbar, Bearbeiten bleibt | Fester Bezug der Rechnung auf den Kunden (siehe Datenmodell); PROJ-3 übersetzt die Ablehnung bereits | `/qa`: echter Beleg gegen die Datenbank (PROJ-3 AC-14 hatte bisher nur einen nachgebildeten) |
| AC-12 | Konto B und Unangemeldete sehen nie Rechnungen von Konto A; ein fremder Kunde wird nicht angenommen | Row Level Security auf allen drei Tabellen; die Funktion arbeitet nur mit dem Konto der Sitzung und sucht den Kunden nur dort | `/qa`: Abfrage als Konto B und anonym direkt bei Supabase → keine Zeilen; Aufruf der Funktion mit der Kunden-Kennung von Konto A → abgelehnt |
| AC-10, EC-8 | Druckansicht passt auf A4, lange Texte sprengen nichts | A4-Stil im Layout der Druckansicht; Umbruchregeln im Dokument | `/qa` im Browser: Druckvorschau mit einer Rechnung mit 50 Positionen und mit 200 Zeichen ohne Leerzeichen; jsdom kann Seitenumbrüche nicht prüfen |
| EC-9 | Privatperson ohne USt-IdNr.: keine leere Zeile | Die Zeile gibt es nur bei vorhandener Nummer | Komponententest des Dokuments |

**Rechenvektoren** (Soll, gelten für Browser und Datenbank gleich; `/build` nimmt sie in die Tests):
Menge 0,5 × 0,01 € = 0,005 → **0,01 €** (EC-6) · zehn Positionen zu je 0,03 € bei 19 %: Netto 0,30 €, Umsatzsteuer
**0,06 €** (aus der Summe, nicht 10 × 0,01 aus den Zeilen), Brutto 0,36 € · Menge 3 × 0,335 € = 1,005 → 1,01 € ·
Menge 99.999,999 × 999.999,99 € ergibt eine Zeilensumme von über 99 Milliarden → abgelehnt (EC-7).

Annahme für die Listengröße: unter 100 Rechnungen im Monat. Die Liste lädt höchstens 500 Rechnungen und zeigt dann den
Hinweis (siehe Entscheidung 19); Supabase würde sonst ab 1000 Zeilen stillschweigend abschneiden.

**Fehlerarten an der Action** (immer ein Ergebnisobjekt, Texte ohne direkte Anrede):

- **Erwartete Ablehnung:**
  - `eingabe_ungueltig`: „Bitte die markierten Felder prüfen.“ Meldung unter jedem betroffenen Feld, Eingaben bleiben
    stehen (AC-6). Beispiele: Beschreibung „Bitte eine Beschreibung eingeben.“, Menge „Menge als Zahl größer 0 eingeben,
    höchstens drei Nachkommastellen, z. B. 1,5.“, Einzelpreis „Betrag mit Komma eingeben, z. B. 19,90.“, zu großer Wert
    „Höchstens 999.999,99 €.“ Die übrigen Meldungen schreibt `/build` im gleichen Stil.
  - `summe_zu_gross`: „Die Bruttosumme darf 99.999.999,99 € nicht übersteigen.“ Steht im Block „Summen“ (das ist bei
    der Bruttosumme das betroffene Feld, EC-7); schon beim Tippen sichtbar, der Knopf bleibt dann gesperrt.
  - `firmendaten_unvollstaendig`: „Die Firmendaten sind unvollständig. Es fehlen: …“ mit Link zu den Firmendaten (EC-4).
  - `kunde_nicht_gefunden`: „Dieser Kunde existiert nicht mehr. Bitte einen anderen Kunden wählen.“ Die Auswahl wird
    geleert, kein „Erneut versuchen“ (EC-4).
  - `nummernkreis_voll`: „Für dieses Rechnungsjahr sind alle 9999 Rechnungsnummern vergeben.“ (Grenze des Formats,
    weit über der Annahme.)
- **Dienst oder Verbindung (EC-3):** Supabase antwortet nicht, die Anfrage scheitert oder die Antwort geht verloren:
  „Die Rechnung konnte nicht gespeichert werden. Bitte erneut versuchen.“ mit dem Knopf „Erneut versuchen“; die
  Eingaben bleiben. Das Wiederholen ist sicher, weil es dieselbe Absendekennung sendet.
- **Nicht angemeldet:** Weiterleitung auf `/anmelden`, es wird nichts verändert.
- **Unerwarteter Fehler in der Action:** Der Server protokolliert einmal mit Fehlercode und Status, nie mit Namen,
  Anschriften oder Beträgen. Der Browser behandelt ihn wie „Dienst oder Verbindung“, damit die Eingaben von bis zu 50
  Positionen nicht verloren gehen (Abweichung von „Fehlerseite“, begründet durch die sichere Wiederholung). Ladefehler
  der Seiten zeigt die Fehlerseite aus PROJ-2.
- **Antwort der Datenbankfunktion:** ein Ergebnis mit `erstellt`, `bereits_vorhanden` oder `abgelehnt` plus Grund
  (die Codes oben). Abgelehnt wird nur vor dem ersten Schreiben; ein unerwarteter Fehler bricht die ganze
  Transaktion ab.

## Datenmodell

**Rechnung** (Tabelle `rechnungen`, Supabase in Frankfurt), viele Zeilen je Konto. Beim Erstellen wird sie sofort
ausgestellt; es gibt keinen Entwurf und keinen Status.

*Zuordnung*
- Kennung — eindeutig, automatisch
- Konto — Pflicht, verweist auf den Supabase-Auth-Nutzer; die Datenbank setzt es aus der Sitzung; wird mit dem Konto gelöscht
- Kunde — Pflicht; fester Bezug auf Kunde **und** Konto zugleich (wie bei den Prüfungen in PROJ-3), also nie ein Kunde
  eines fremden Kontos. Das Löschen des Kunden wird verhindert, solange diese Rechnung besteht; die Prüfung geschieht
  erst am Ende der Transaktion (Entscheidung 12)
- Absendekennung — Pflicht, UUID, vom Formular beim Öffnen vergeben; je Konto eindeutig (EC-2)

*Nummer*
- Laufnummer — Pflicht, ganze Zahl 1 bis 9999
- Rechnungsnummer — berechnet, Text aus acht Ziffern: Jahr des Rechnungsdatums (vierstellig) und Laufnummer
  vierstellig mit führenden Nullen, z. B. `20260001`; je Konto eindeutig

*Angaben*
- Rechnungsdatum — Pflicht, Kalendertag von 01.01.2000 bis 31.12.2099
- Leistungsdatum — Pflicht, Kalendertag im selben Bereich (darf vor oder nach dem Rechnungsdatum liegen)
- Zahlungsziel — Pflicht, ganze Zahl 0 bis 90 (Tage)
- Fällig am — berechnet: Rechnungsdatum plus Zahlungsziel

*Rechnungssteller (feste Kopie der Firmendaten, Spalten mit Vorsatz `aussteller_`)*
- Firmenname (Pflicht, höchstens 100), Straße (Pflicht, 100), PLZ (Pflicht, 10), Ort (Pflicht, 60), Land (Pflicht,
  Ländercode zwei Buchstaben), Steuernummer (höchstens 20) und USt-IdNr. (höchstens 14; mindestens eine von beiden),
  IBAN (Pflicht, 34), BIC (11), Bankname (70), Telefon (30), Kontakt-E-Mail (254), Fußzeile (500). Gleiche Längen wie in
  den Firmendaten; freiwillige Angaben dürfen leer sein.

*Empfänger (feste Kopie der Kundendaten, Vorsatz `empfaenger_`)*
- Name (Pflicht, höchstens 100), Straße (Pflicht, 100), PLZ (Pflicht, 10), Ort (Pflicht, 60), Land (Pflicht, zwei
  Buchstaben), USt-IdNr. (höchstens 14, leer bei Privatpersonen). **Nicht** kopiert: Kundenart, E-Mail und der Status der
  USt-IdNr.-Prüfung — sie stehen nicht auf der Rechnung (Datensparsamkeit).

*Summen (von der Datenbank berechnet, nie vom Browser übernommen)*
- Nettosumme, Umsatzsteuer gesamt, Bruttosumme — Beträge mit zwei Nachkommastellen, nie negativ, Bruttosumme höchstens
  99.999.999,99; Bruttosumme = Nettosumme + Umsatzsteuer gesamt (als Regel der Tabelle)
- Erstellt am — Zeitstempel, von der Datenbank gesetzt

**Rechnungsposition** (Tabelle `rechnungspositionen`), eine Zeile je Position, gehört genau einer Rechnung:

- Kennung — eindeutig, automatisch
- Rechnung und Konto — Pflicht; fester Bezug auf Rechnung **und** Konto zugleich; wird mit der Rechnung gelöscht
- Nummer der Position — Pflicht, 1 bis 50, je Rechnung eindeutig (Reihenfolge wie eingegeben)
- Beschreibung — Pflicht, Text, 1 bis 200 Zeichen
- Menge — Pflicht, Dezimalzahl größer 0, höchstens 99.999,999 (drei Nachkommastellen)
- Einheit — Pflicht, Text, 1 bis 20 Zeichen (Freitext, Vorbelegung „Stück“ im Formular)
- Einzelpreis netto — Pflicht, Betrag von 0 bis 999.999,99 (zwei Nachkommastellen)
- Umsatzsteuersatz — Pflicht, einer von: 19, 7, 0 (Prozent; als Wertliste, nicht als feste Spalten)
- Summe netto — berechnet: Menge × Einzelpreis, auf den Cent kaufmännisch gerundet (0,005 wird 0,01)

**Umsatzsteuer je Satz** (Tabelle `rechnungssteuern`), eine Zeile je Steuersatz, der auf der Rechnung vorkommt:

- Rechnung und Konto — fester Bezug wie bei den Positionen; wird mit der Rechnung gelöscht
- Steuersatz — einer von 19, 7, 0; je Rechnung nur einmal
- Nettobetrag — Summe der „Summe netto“ aller Positionen dieses Satzes
- Steuerbetrag — Nettobetrag × Satz ÷ 100, auf den Cent kaufmännisch gerundet (also **aus der Summe**, nicht je Position)

Die Nettosumme der Rechnung ist die Summe der Nettobeträge, die Umsatzsteuer gesamt die Summe der Steuerbeträge.

- **Zugriff (alle drei Tabellen):** angemeldete Nutzer **lesen** nur Zeilen ihres eigenen Kontos. Anlegen, Ändern und
  Löschen ist ihnen auf der Tabelle nicht erlaubt (AC-9). Unangemeldete sehen und tun nichts. Geschrieben wird
  ausschließlich von der Funktion `rechnung_ausstellen` (Entscheidung 2).
- **Die Funktion** liegt im nicht öffentlichen Schema `private` und läuft mit erhöhten Rechten; ihr Suchpfad ist
  festgelegt, ihr Ausführungsrecht haben nur angemeldete Nutzer. Der Browser erreicht sie nur über eine schmale
  öffentliche Durchreiche gleichen Namens, die mit den Rechten des Aufrufers läuft und nichts weiter tut. Die Funktion
  nimmt das Konto **nie** als Eingabe, sondern liest es aus der Sitzung.
- **Aufbewahrt:** Rechnungen bis das Konto gelöscht wird; kein Nutzer kann eine löschen. Prototype: keine echten
  Kundendaten. Gesetzliche Aufbewahrungsfristen und das Löschen personenbezogener Daten auf Rechnungen sind vor dem
  Produktivbetrieb zu klären (`/init quality`, `/dsgvo`; PRD „GoBD-konforme Archivierung“ ist kein Ziel von Version 1).
- **Datenweitergabe:** keine. Die Funktion ruft keinen externen Dienst auf.
- **Testdaten:** Testrechnungen lassen sich nur mit ihrem Konto entfernen. `/qa` legt dafür eigene Testkonten an und
  löscht am Ende nur diese (ADR-001).

## Verhalten und Zugriff

Alle Operationen verlangen eine Anmeldung (Weiterleitung auf `/anmelden`, sonst keine Wirkung). Jede validiert die
Eingabe auf dem Server erneut, auch die Kennung der Rechnung (muss eine gültige Kennung sein, sonst „nicht gefunden“).

- **Rechnungen auflisten:** nur eigene; je Zeile Kennung, Rechnungsnummer, Name des Empfängers (aus der Kopie),
  Rechnungsdatum, Bruttosumme. Sortiert nach Erstellzeitpunkt, neueste zuerst. Es werden 501 Zeilen angefordert; bei 501
  zeigt die Seite 500 und den Hinweis.
- **Rechnung laden:** nur eine eigene, mit allen Positionen (nach Nummer der Position) und Steuerzeilen (Satz absteigend);
  sonst „nicht gefunden“.
- **Kunden für die Auswahl laden:** nur eigene, nur Kennung, Name und Ort, sortiert nach Name (deutsche Sortierregel).
- **Rechnung erstellen** (Action `rechnungErstellen`):
  1. Anmeldung prüfen; Eingabe mit dem Schema prüfen (nichts vom Browser berechnete wird übernommen); Summen aus den
     Positionen berechnen und die Grenze der Bruttosumme prüfen.
  2. Die Datenbankfunktion mit Kunde, Rechnungsdatum, Leistungsdatum, Zahlungsziel, Positionen und Absendekennung
     aufrufen. Mengen und Preise gehen als **Text mit Punkt** (nie als Gleitkommazahl) an die Datenbank.
  3. Die Antwort übersetzen (siehe Fehlerarten). Bei Erfolg zeigt der Browser „Rechnung 20260001 erstellt“ und öffnet
     die Rechnung. `bereits_vorhanden` verhält sich für den Nutzer genauso.
- **Die Funktion `rechnung_ausstellen`**, alles in einer Transaktion:
  1. Sitzung prüfen (kein Nutzer: abgelehnt).
  2. Die Firmendaten-Zeile des Kontos sperren und lesen. Ab hier laufen gleichzeitige Aufträge desselben Kontos
     nacheinander (EC-1, EC-2); Änderungen an den Firmendaten warten, bis die Rechnung steht.
  3. Gibt es für Konto und Absendekennung schon eine Rechnung: diese zurückgeben, nichts weiter tun (`bereits_vorhanden`).
  4. Die Eingabe nochmals prüfen: 1 bis 50 Positionen, alle Wertebereiche und Wertlisten, Datumsbereich, Zahlungsziel
     (`eingabe_ungueltig`; nur über einen Aufruf an der App vorbei möglich).
  5. Firmendaten vollständig? Pflicht: Firmenname, Straße, PLZ, Ort, Land, Steuernummer oder USt-IdNr., IBAN
     (`firmendaten_unvollstaendig`, mit den fehlenden Angaben). Dieselbe Liste wie `fehlendePflichtangaben` in PROJ-1.
  6. Den Kunden des Kontos lesen und gegen gleichzeitiges Löschen sperren (`kunde_nicht_gefunden`).
  7. Zeilensummen, Nettobeträge und Steuerbeträge je Satz, Nettosumme, Umsatzsteuer und Bruttosumme berechnen;
     über der Grenze `summe_zu_gross`.
  8. Laufnummer: höchste Laufnummer des Kontos im Jahr des Rechnungsdatums plus 1, ohne Rechnung 1; über 9999
     `nummernkreis_voll`.
  9. Rechnung mit der Kopie von Firmen- und Kundendaten, Positionen und Steuerzeilen schreiben; Kennung und
     Rechnungsnummer zurückgeben.
- **Es gibt keine Operation zum Ändern oder Löschen einer Rechnung** (Spec „Nicht enthalten“).
- **Kunde löschen** (PROJ-3, unverändert): scheitert mit der Meldung „Dieser Kunde hat Rechnungen und kann nicht
  gelöscht werden.“, sobald eine Rechnung auf ihn verweist; Bearbeiten bleibt möglich (AC-11).

**Formular, Verhalten im Browser:**
- Rechnungsdatum ist mit dem heutigen Tag in deutscher Zeit (`Europe/Berlin`) vorbelegt, bestimmt vom Server beim Aufruf
  der Seite. Das Leistungsdatum **folgt dem Rechnungsdatum, solange der Nutzer es nicht selbst geändert hat**.
- Zahlungsziel 14, Einheit „Stück“ und Steuersatz 19 % sind vorbelegt; Menge, Preis und Beschreibung sind leer. Das
  Formular startet mit einer Position. „Entfernen“ ist bei der letzten Position gesperrt, „Position hinzufügen“ bei
  50 mit dem Hinweis „Höchstens 50 Positionen.“
- Zahlen werden nur mit **Komma** als Dezimaltrenner gelesen (Menge `1,5`, Preis `19,90`); ein Punkt ist ungültig und
  zeigt die Meldung mit Beispiel. Unlesbare Werte zählen in der Vorschau als 0 und zeigen bei der Position „–“.
- „Rechnung erstellen“ prüft zuerst das Formular; bei Fehlern erscheint kein Dialog, die Felder sind markiert (AC-6).
  Sind alle Angaben gültig, fragt der Dialog nach. Erst „Rechnung erstellen“ im Dialog sendet ab.
- Die **Absendekennung** erzeugt der Browser beim Öffnen des Formulars aus dem Zufallsgenerator des Browsers (der auch
  ohne HTTPS verfügbar ist, anders als `randomUUID`, weil die App später im lokalen Netz der NAS laufen kann). Sie
  bleibt gleich, bis das Formular verlassen wird; ein neues Öffnen vergibt eine neue.

## Abhängigkeiten

Keine neuen Pakete. Genutzt werden die vorhandenen `@supabase/ssr`, `zod`, `react-hook-form`,
`@hookform/resolvers`, `sonner` und die Bausteine unter `src/components/ui/`.

## Einstellungen, die du vornimmst

Keine. Die Migration wird wie bei PROJ-1 und PROJ-3 eingespielt. Zur Kontrolle beim Bauen (kein Klickschritt, solange
der Standard gilt): In Supabase unter Settings → API → „Exposed schemas“ darf `private` nicht stehen.

## Technische Entscheidungen

| # | Entscheidung | Begründung | Alternative | Nachteil | Datum |
| --- | --- | --- | --- | --- | --- |
| 1 | Erstellen ist eine einzige Datenbankfunktion in einer Transaktion: Nummer, Rechnung, Positionen, Steuerzeilen, Kopie | Ohne Teilzustände und ohne verbrauchte Nummer bei Abbruch (EC-3); Sperre und Eindeutigkeit an einer Stelle (EC-1, EC-2) | Mehrere Aufrufe aus der App (Kopf, dann Positionen) | Ein Teil der Logik steht in SQL und ist nur mit echter Datenbank prüfbar | 2026-12-18 |
| 2 | **Tragend:** Schreiben geht nur über diese Funktion (erhöhte Rechte); Nutzer haben auf den Tabellen nur „lesen“ | Unveränderbarkeit (AC-9) und richtige Summen werden in der Datenbank erzwungen, nicht nur in der Oberfläche; wer die Schnittstelle direkt aufruft, kommt nicht daran vorbei | Schreibrechte mit Row Level Security plus Trigger gegen Änderungen | Die Funktion umgeht Row Level Security: Konto- und Kundenprüfung stehen in ihr, ein Fehler dort wäre eine Sicherheitslücke. Gemildert nach Supabase-Leitfaden: nicht öffentliches Schema, fester Suchpfad, Ausführung nur für Angemeldete, Konto nur aus der Sitzung. Umkehrkosten: Funktion neu fassen (Migration), Daten bleiben. Kleinster Test: `/qa`-Angriff mit direkten Schreib- und Fremdkonto-Aufrufen | 2026-12-18 |
| 3 | Die Datenbank berechnet die gespeicherten Summen selbst; der Browser berechnet nur die Vorschau, die Action nur die Grenzprüfung | AC-7 „Server rechnet neu“; ein direkter Aufruf kann keine falschen Summen speichern (ADR-004: Calculum rechnet) | App berechnet und übergibt die Summen | Die Regel gibt es zweimal (TypeScript, SQL); gegen Abweichung dieselben Rechenvektoren auf beiden Seiten | 2026-12-18 |
| 4 | Rechnen mit ganzen Zahlen (Menge in Tausendsteln, Preise in Cent, `BigInt`), in der Datenbank mit exakten Dezimalzahlen; Mengen und Preise gehen als Text an die Datenbank | Gleitkomma rundet 0,005 nicht sicher auf 0,01; das Produkt aus Höchstmenge und Höchstpreis passt nicht in eine normale JavaScript-Zahl | Rechenpaket (decimal.js, big.js) | Kleiner eigener Rechencode; kein neues Paket | 2026-12-18 |
| 5 | Zahlen nur mit Komma, kein Tausenderpunkt | „1.5“ oder „1.234“ lassen sich nicht sicher lesen; ein stilles Fehllesen bei Geld ist schlimmer als eine Meldung | Beides erlauben und raten | „1.234,56“ wird abgelehnt; die Meldung nennt ein Beispiel | 2026-12-18 |
| 6 | Rechnungsnummer = höchste Laufnummer des Kontos im Jahr plus 1, unter der Sperre; kein eigener Zähler | Lückenlos von selbst, weil nichts gelöscht wird und ein abgebrochener Versuch nichts hinterlässt; ein Objekt weniger | Datenbank-Sequenz (Lücken nach Abbruch, kein Zähler je Jahr); eigene Zählertabelle | Gilt nur, solange Rechnungen nie gelöscht werden. Kommt später Löschen oder Archivieren, braucht es einen Zähler (Migration aus den vorhandenen Nummern) | 2026-12-18 |
| 7 | Gesperrt wird die Firmendaten-Zeile des Kontos | Sie gibt es immer genau einmal je Konto (PROJ-1), wird ohnehin gelesen und hält zugleich die Firmendaten während des Erstellens fest | Beratungssperre auf einer Kennung; Zählerzeile | Eine gleichzeitige Änderung der Firmendaten wartet wenige Millisekunden | 2026-12-18 |
| 8 | Absendekennung je Konto einmalig; eine zweite Anfrage liefert die vorhandene Rechnung | Deckt Doppelklick, zwei Tabs und die verlorene Antwort (EC-2, EC-3); schließt auch die Lücke, die PROJ-3 beim Speichern offen ließ | Nur den Knopf sperren | Wird nach verlorener Antwort mit geänderten Eingaben erneut gesendet, öffnet sich die schon erstellte Rechnung (die Änderungen gelten nicht; die Rechnung ist sichtbar und fest). Sehr seltener Fall | 2026-12-18 |
| 9 | Kopie der Firmen- und Kundendaten als eigene Spalten auf der Rechnung | Fest, nachprüfbar und mit Längen versehen; die spätere E-Rechnung (ADR-004) braucht genau diese Felder. Nicht kopiert, was nicht auf der Rechnung steht | Kopie als freier JSON-Text; Verweis plus Änderungsverlauf | Breite Tabelle; ein neues Feld in den Firmendaten braucht eine Migration, wenn es auf die Rechnung soll | 2026-12-18 |
| 10 | Umsatzsteuer je Satz als eigene Tabelle | Die Beträge stehen fest und ändern sich nie durch eine spätere Rundungsänderung; eine Zeile je Satz passt zur Aufteilung der E-Rechnung | Feste Spalten je Satz (19, 7, 0); beim Anzeigen neu berechnen | Eine Tabelle und ein Lesevorgang mehr | 2026-12-18 |
| 11 | Steuersätze als Wertliste (0, 7, 19) statt in Spaltennamen | Ändert der Gesetzgeber einen Satz, ändert sich eine Liste in einer Migration, nicht das Gerüst (2020 gab es 16 % und 5 %) | Fest verdrahtete Sätze | Neue Sätze brauchen weiterhin eine Migration und eine Änderung der Spec | 2026-12-18 |
| 12 | Der feste Bezug Rechnung → Kunde verhindert das Löschen; geprüft wird erst am Ende der Transaktion | Beim Löschen eines ganzen Kontos entfernt die Datenbank Kunden und Rechnungen in nicht festgelegter Reihenfolge; eine sofortige Prüfung scheiterte daran, ein aufgeschobenes „Verhindern“ nicht (Supabase-Leitfaden zu Kaskaden). Testkonten lassen sich so aufräumen | Sofort prüfen (Konto-Löschen scheitert) | Der Fehler kommt beim Abschluss statt in der Zeile. `/build` muss belegen, dass die App ihn weiterhin als Code 23503 erhält (sonst auf „sofort“ umstellen und Testkonten über ihre Rechnungen zuerst bereinigen) | 2026-12-18 |
| 13 | Rechnungen gehen mit dem Konto, Nutzer löschen nie | Passt zu ADR-002 und zur Spec (unveränderbar) | Konto-Löschen durch Rechnungen sperren | Aufbewahrungsfristen sind vor dem Produktivbetrieb zu klären | 2026-12-18 |
| 14 | Rechnungsnummer, Fälligkeit und Zeilensumme sind berechnete Spalten | Sie können nicht von den Angaben abweichen | In der App berechnen und speichern | — | 2026-12-18 |
| 15 | Datumsbereich 2000 bis 2099, Zahlungsziel 0 bis 90 | Die Nummer braucht ein vierstelliges Jahr; ein Tippfehler wie das Jahr 0202 darf keine Nummer erzeugen. Die Spec nennt nur das Zahlungsziel | Keine Grenze | Rechnungen vor 2000 und nach 2099 sind nicht möglich | 2026-12-18 |
| 16 | „Heute“ ist der Tag in Berlin, vom Server beim Öffnen der Seite bestimmt | Unabhängig von der Zeitzone des Browsers; wie die Zeitpunkte in PROJ-3 | Datum des Browsers | Ein über Mitternacht offenes Formular behält den alten Tag | 2026-12-18 |
| 17 | Bestätigungsdialog vor dem Erstellen | Seitenmuster in `docs/app-shell.md`: „Endgültige Aktionen (Löschen, Ausstellen) fragen vorher in einem Dialog nach“; die Rechnung ist danach fest | Direkt erstellen (wie in der Spec formuliert) | Ein Klick mehr. AC-6 und AC-7 sprechen von einem Schritt; Klarstellung offen (siehe Offene Fragen) | 2026-12-18 |
| 18 | Liste sortiert nach Erstellzeitpunkt | Das Rechnungsdatum ist frei wählbar (EC-5), die Nummer folgt dem Jahr des Datums; „neueste“ ist am eindeutigsten die zuletzt geschriebene | Nach Rechnungsdatum oder Nummer | Bei rückdatierten Rechnungen sind Datum und Nummer in der Liste nicht geordnet | 2026-12-18 |
| 19 | Liste lädt höchstens 500 Rechnungen und sagt es, wenn es mehr gibt | Die Spec verlangt keine Seitenwechsel; Supabase schneidet ab 1000 Zeilen still ab, das wäre ein Fehler ohne Meldung | Alle laden; Seitenwechsel einbauen | Ältere Rechnungen sind dann nur über ihre Adresse erreichbar; Seitenwechsel wären eine Änderung der Spec | 2026-12-18 |
| 20 | Name in der Liste und auf der Rechnung aus der Kopie, nicht vom Kunden | Eine spätere Umbenennung des Kunden ändert keine alte Rechnung (AC-8); die Liste braucht keine Verknüpfung | Namen über den Kunden lesen | — | 2026-12-18 |
| 21 | Erstellen als Server Action mit der Sitzung des Nutzers, Aufruf der Funktion über die Schnittstelle von Supabase | Wie Firmendaten und Kunden (PROJ-1, PROJ-3); kein Generalschlüssel in der App | Eigene API-Route; Aufruf mit geheimem Schlüssel | — | 2026-12-18 |
| 22 | Druckansicht als eigene Seite in einer eigenen Routengruppe, Dokument-Komponente geteilt; der Druckdialog öffnet nicht von selbst | Laut `docs/app-shell.md` ohne Rahmen; eine Vorschau vor dem Drucken; die Rechnung sieht an beiden Stellen gleich aus | Druckstil im Rahmen (Rahmen nur ausgeblendet); Druckdialog automatisch | Zwei Klicks bis zum Druckdialog | 2026-12-18 |
| 23 | Kundenauswahl als gewöhnliches Auswahlfeld, nicht durchsuchbar | Annahme: wenige hundert Kunden; einfach und zugänglich | Auswahlfeld mit Suche | Bei sehr vielen Kunden unhandlich | 2026-12-18 |
| 24 | Einheit bleibt Freitext (Spec) | Spec-Entscheidung; die E-Rechnung braucht später Einheitencodes, die Zuordnung ist Sache dieser späteren Arbeit (ADR-004) | Auswahlliste mit Codes | Freitexte wie „Std.“ und „Stunde“ lassen sich später nicht automatisch zuordnen | 2026-12-18 |

## Offene Fragen

- [x] PROJ-2 AC-3 („Rechnungen“ zeigt einen Platzhalter ohne Knopf) gilt nach PROJ-4 nicht mehr. → per `/refine PROJ-2` angepasst (2026-12-19). Vor `/qa` PROJ-4 per
  `/refine PROJ-2` die Spec anpassen, sonst meldet die Regression einen falschen Fehler (wie bei PROJ-3 und „Kunden“).
- [x] Spec: Soll der Bestätigungsdialog (Entscheidung 17) in AC-7 stehen, oder soll direkt erstellt werden? Als Frage in
  `spec.md` eingetragen. → Dialog bleibt (2026-12-19).
- [x] Spec: Was zeigt die Liste ab der 501. Rechnung (Entscheidung 19), und was heißt „neueste zuerst“ (Entscheidung 18)?
  Als Frage in `spec.md` eingetragen.
- [x] `/build` prüft gegen die echte Datenbank: (a) Löschen eines Kunden mit Rechnung liefert der App den Code 23503
  (Entscheidung 12); (b) Löschen eines Testkontos mit Kunden und Rechnungen gelingt; (c) `private` ist nicht öffentlich
  erreichbar; (d) die Rechenvektoren ergeben in der Datenbank dieselben Werte wie im Browser.
  Stand 2026-12-19 (Rückmeldung des Nutzers): (a) bestätigt, Kunde mit Rechnung ist nicht löschbar; (c) bestätigt,
  `private` ist nicht erreichbar; (d) bestätigt, alle Berechnungen klappen, die Grenzmeldungen erscheinen
  („Höchstens 99.999,999.“, „Höchstens 999.999,99 €.“, „Die Bruttosumme darf 99.999.999,99 € nicht übersteigen.“).
  (b) bestätigt (2026-12-19, Prüfung mit abgebrochener Transaktion gegen die Datenbank): Ein Konto mit Kunde und
  Rechnung lässt sich löschen. Nach dem Löschen und `set constraints all immediate` sind Rechnungen, Kunden,
  Positionen und Firmendaten des Kontos weg, ohne Fremdschlüsselfehler; danach 0 Testkonten, 0 Rechnungen, 0 Kunden
  mit dem Testnamen. Die Rückmeldung des Nutzers zu (b) war missverständlich (Kunde statt Konto).

## Umsetzungshinweise (aus `/build`)

Abweichungen und Belege, die beim Bauen entstanden sind. Keine Änderung an Spec oder Datenmodell.

- **Spaltenname der Positionsnummer:** `positionsnummer` statt `position` (`position` ist ein SQL-Schlüsselwort).
- **Steuerbetrag als berechnete Spalte:** In `rechnungssteuern` ist `steuerbetrag` berechnet
  (`round(nettobetrag * steuersatz / 100, 2)`), wie Zeilensumme und Fälligkeit (Entscheidung 14). Die Funktion schreibt
  nur den Nettobetrag je Satz.
- **Rechenvektor 3:** Gemeint ist Menge 0,335 × 3,00 € = 1,005 → 1,01 €. Ein Einzelpreis hat höchstens zwei
  Nachkommastellen, „3 × 0,335 €“ ist keine gültige Eingabe.
- **Antwort ohne Sitzung:** Die Funktion lehnt mit dem Grund `nicht_angemeldet` ab. Unangemeldete erreichen sie
  ohnehin nicht (kein Ausführungsrecht für `anon`).
- **Migration** `supabase/migrations/20261218192737_rechnungen.sql`, eingespielt am 2026-12-18 nach Rückfrage, vorher ein
  Probelauf in einem einzigen SQL-Block, der am Ende absichtlich abbrach (keine bleibenden Daten, auch keine
  Testkonten).
- **Prüfpunkte aus „Offene Fragen“ (Probelauf mit zwei Testkonten, danach zurückgenommen):**
  - (a) Kunde mit Rechnung löschen: Die Anweisung läuft durch, die aufgeschobene Prüfung meldet **23503**, der Kunde
    bleibt. **Geklärt (2026-12-19, von Hand im Browser durch Eric):** Die Schnittstelle gibt den Fehler als 23503 weiter, die App zeigt die Meldung wie erwartet; die aufgeschobene Prüfung (Entscheidung 12) bleibt. Nachweis im Browser: Kunde mit Rechnung löschen → Meldung „Dieser Kunde hat Rechnungen und
    kann nicht gelöscht werden.“ (AC-11, `/qa`).
  - (b) Konto mit Kunden und Rechnungen löschen: gelingt, keine Reste.
  - (c) `private` ist nicht erreichbar: Die API antwortet `PGRST106` („Only the following schemas are exposed:
    public, graphql_public“). Anonym liefern alle drei Tabellen „permission denied“ (42501), der Aufruf der Funktion
    ebenso.
  - (d) Rechenvektoren in der Datenbank: 0,5 × 0,01 € → 0,01 €; zehnmal 0,03 € bei 19 % → netto 0,30 €, Steuer
    0,06 €, brutto 0,36 €; 0,335 × 3,00 € → 1,01 €, 7 % darauf 0,07 €; Höchstmenge × Höchstpreis → `summe_zu_gross`.
    Gleiche Werte wie `rechnung.rules.ts`.
  - Außerdem belegt: Nummern 20260001 bis 20260003 und 20250001 (EC-5); gleiche Absendekennung →
    `bereits_vorhanden` mit derselben Nummer (EC-2); fremder oder unbekannter Kunde → `kunde_nicht_gefunden`
    (AC-12); leere Firmendaten → `firmendaten_unvollstaendig` mit allen sieben Angaben; direktes Ändern, Löschen und
    Anlegen als Nutzer → 42501 (AC-9); Konto B sieht keine Zeile von Konto A. Ungültige Eingaben (Komma, 0, Satz 16,
    negativ, leere Beschreibung, Zahlungsziel 91, Jahr 1999, 0 oder 51 Positionen, Objekt statt Liste) →
    `eingabe_ungueltig`. Nicht im Probelauf: gleichzeitige Aufrufe (EC-1), das bleibt bei `/qa`.
- **Sicherheits-Advisor von Supabase** nach dem Einspielen: keine neue Meldung (nur die bekannte zu „Leaked Password
  Protection“).
- **Action:** Eine ungültige Absendekennung (keine UUID) gilt als `eingabe_ungueltig` ohne Feldfehler; über die App
  kommt sie nicht vor.
- **Summen-Vorschau:** Unlesbare Mengen und Preise zählen als 0 (wie im Design), ein unbekannter Steuersatz als 19 %.
  Gespeichert wird ohnehin nur, was Schema und Datenbank annehmen.
- **Breiten in Formularkarten:** Positionen-Editor und Karte „Rechnung“ richten ihre Spalten nach der Kartenbreite
  (Container-Abfragen), nicht nach der Fensterbreite, weil die Karte neben der Seitenleiste schmaler ist als das Fenster.
- **Positionen entfernen:** Danach springt der Fokus auf die Beschreibung der Nachbarposition, damit er nicht mit dem
  Knopf verschwindet.
- **Formular:** Ob das Leistungsdatum selbst geändert wurde, merkt sich ein State-Wert. „Erneut versuchen“ geht durch
  dieselbe Prüfung und denselben Bestätigungsdialog wie das Absenden und sendet erst nach der Bestätigung die
  aktuellen Werte mit derselben Absendekennung (Entscheidungen 8 und 17); bei zu großer Bruttosumme ist der Knopf
  wie der Hauptknopf gesperrt (EC-7). Bei
  `kunde_nicht_gefunden` steht der Grund am Kundenfeld und zusätzlich „Bitte die markierten Felder prüfen.“ über den
  Knöpfen, ohne „Erneut versuchen“. Die Kundenauswahl zeigt „Name, Ort“ und ohne Auswahl „Kunden wählen“.
- **Druckansicht:** Ränder 20 mm oben und unten, 18 mm links und rechts; beim Druck ist der Grund immer weiß. Der Stil
  steht als `<style>` im Layout der Routengruppe `(druck)` und verschwindet mit ihr. Der Seitentitel ist
  „Rechnung 20260001“, damit „Als PDF speichern“ diesen Dateinamen vorschlägt; Titel und Seite laden die Rechnung
  dank React `cache` nur einmal. „Rechnung ansehen“ hat den festen Titel „Rechnung“ (wie „Kunde“).
- **Rauchtest der gebauten App** ohne Anmeldung: `/rechnungen`, `/rechnungen/neu`, `/rechnungen/<id>` und
  `/rechnungen/<id>/druck` leiten auf `/anmelden` um. **Nicht geprüft beim Bauen:** die Seiten mit Anmeldung bei 375,
  768 und 1440 px, die Browser-Konsole, die Druckvorschau (A4, 50 Positionen, lange Texte) und Prüfpunkt (a) im
  Browser. Das bleibt bei `/qa`.
