# Design-System — ARIES / Calculum

> Verbindliche Gestaltungswerte für Calculum. `/build` wendet sie an, ohne erneut zu fragen.
> Grundlage: Farben des ARIES-Logos, übernommen aus dem Design-System der ZUGFeRD-API, damit beide
> Werkzeuge zusammengehören. Charakter: sachlich, ruhig, vertrauenswürdig.

## Farben

Token-Format: HSL-Tripel für `src/app/globals.css` (`--token: H S% L%`), Hex zur Orientierung.
Textfarben erreichen einen Kontrast von mindestens 4,5:1.

### Hell (`:root`)

| Token | Hex | HSL | Verwendung |
|---|---|---|---|
| `--background` | `#FAFAF9` | `60 9.1% 97.8%` | Seitenhintergrund |
| `--foreground` | `#1C1E22` | `220 9.7% 12.2%` | Text |
| `--card` / `--popover` | `#FFFFFF` | `0 0% 100%` | Karten, Dialoge, durch Rahmen abgesetzt |
| `--card-foreground` / `--popover-foreground` | `#1C1E22` | `220 9.7% 12.2%` | |
| `--primary` | `#4F6A7E` | `206 22.9% 40.2%` | Schieferblau: Hauptaktion, aktive Navigation |
| `--primary-foreground` | `#FAFAF9` | `60 9.1% 97.8%` | |
| Primär hover | `#435A6B` | `206 23% 34.1%` | |
| Primär aktiv | `#374A58` | `205 23.1% 28%` | |
| `--primary-subtle` | `#EEF2F5` | `206 25.9% 94.7%` | aktive Nav-Zeile, ausgewählte Tabellenzeile |
| `--secondary` | `#F6ECED` | `354 35.7% 94.5%` | Fläche für Bordeaux-Hervorhebungen |
| `--secondary-foreground` | `#7A161E` | `355 69.4% 28.2%` | Bordeaux: Badges, Markenakzent |
| `--accent` | `#F1F3F5` | `210 16.7% 95.3%` | Hover-Fläche für Ghost- und Outline-Elemente |
| `--accent-foreground` | `#1C1E22` | `220 9.7% 12.2%` | |
| Markenakzent Altrosa | `#C3958D` | `9 31% 65.9%` | **nur** Flächen und Linien, nie Text |
| `--muted` | `#F1F3F5` | `210 16.7% 95.3%` | Tabellenkopf |
| `--muted-foreground` | `#5B6470` | `214 10.3% 39.8%` | gedämpfter Text |
| `--border` / `--input` | `#E7ECF2` | `213 29.7% 92.7%` | Rahmen, Trennlinien |
| `--ring` | `#4F6A7E` | `206 22.9% 40.2%` | Fokusring |
| `--destructive` | `#B42318` | `4 76.5% 40%` | Fehler, Löschen |
| `--destructive-foreground` | `#FAFAF9` | `60 9.1% 97.8%` | |
| `--success` | `#067647` | `155 90.3% 24.3%` | „USt-IdNr. gültig“, gespeichert |
| `--warning` | `#B54708` | `22 91.5% 37.1%` | Warnungen, z. B. „VIES nicht erreichbar“ |

### Dunkel (`.dark`)

| Token | Hex | HSL |
|---|---|---|
| `--background` | `#131518` | `216 11.6% 8.4%` |
| `--foreground` | `#ECECEA` | `60 5% 92.2%` |
| `--card` / `--popover` | `#1F2328` | `213 12.7% 13.9%` |
| `--card-foreground` / `--popover-foreground` | `#ECECEA` | `60 5% 92.2%` |
| `--primary` | `#9FB4C4` | `206 23.9% 69.6%` |
| `--primary-foreground` | `#131518` | `216 11.6% 8.4%` |
| Primär hover / aktiv | `#B4C5D2` / `#C8D5DF` | `206 25% 76.5%` / `206 26.4% 82.9%` |
| `--primary-subtle` | `#1C232A` | `210 20% 13.7%` |
| `--secondary` | `#2A1A1C` | `352 23.5% 13.3%` |
| `--secondary-foreground` | `#D97B83` | `355 55.3% 66.7%` |
| `--accent` / `--muted` | `#262A2F` | `213 10.6% 16.7%` |
| `--accent-foreground` | `#ECECEA` | `60 5% 92.2%` |
| `--muted-foreground` | `#A3ACB7` | `213 12.2% 67.8%` |
| `--border` / `--input` | `#262A2F` | `213 10.6% 16.7%` |
| `--ring` | `#9FB4C4` | `206 23.9% 69.6%` |
| `--destructive` | `#F97066` | `4 92.5% 68.8%` |
| `--destructive-foreground` | `#131518` | `216 11.6% 8.4%` |
| `--success` / `--warning` | `#47CD89` / `#FDB022` | `150 57.3% 54.1%` / `39 98.2% 56.3%` |

## Typografie

- **Oberfläche:** Inter über `next/font`.
- **Kennungen:** JetBrains Mono für USt-IdNr., IBAN und Rechnungsnummern.
- **Beträge und Mengen:** Inter mit `tabular-nums`, in Tabellen rechtsbündig, deutsches Format
  (`1.234,56 €`).
- **Größen:** 12 (Hinweise) · 14 (Fließtext, Tabellen) · 16 (hervorgehoben) · 20 (Abschnittstitel) ·
  24 (Seitentitel) · 30 px (Anmeldeseite).
- **Gewichte:** Überschriften 600, Fließtext 400, Tabellenkopf 500.

## Radius, Abstände, Ebenen

- **Radius:** einheitlich `--radius: 0.375rem` (6 px).
- **Abstände:** 4-px-Raster; Karten-Innenabstand 24 px; zwischen Seitenabschnitten 32 px.
- **Flächen trennen:** dünne Rahmen statt Schatten. Nur Dialoge und Popover haben einen leichten
  Schatten.

## Komponenten-Konventionen

- **Buttons:** 36 px hoch. Pro Seite höchstens eine Hauptaktion (`default`), sonst `outline` oder
  `ghost`.
- **Löschen und andere zerstörende Aktionen:** `destructive`, immer mit Symbol, Text und
  Bestätigungsdialog.
- **Formularfelder:** 36 px hoch, Label darüber, Hilfetext oder Fehlermeldung mit Symbol darunter.
- **Tabellen:** kompakt (Zeilenhöhe 40 px).
- **Status-Badges:** immer mit Text, nie nur Farbe.
- **Leerer Zustand:** Symbol, ein Satz, die passende Aktion (z. B. „Noch keine Rechnung – Rechnung
  schreiben“).
- **Ladezustand:** Skeleton in der Form des Inhalts.
- **Fehlerzustand:** in Klartext, was passiert ist und was man tun kann, plus „Erneut versuchen“.
- **Hover und Fokus:** jedes interaktive Element hat einen sichtbaren Hover-Zustand und einen
  Fokusring (2 px `--ring`, 2 px Abstand).

## Logo

- `public/brand/aries.svg` (hell) und `public/brand/aries-dunkel.svg` (dunkel), aus der ZUGFeRD-API
  übernommen. Die Schrift ist hier in Pfade umgewandelt; es ist keine Schriftdatei eingebettet.
- Platzierung: oben in der Navigation und zentriert über der Anmeldekarte.
- Daneben bzw. darunter der Produktname „Calculum“ in Inter 600.
- Einbindung nur über eine gemeinsame Logo-Komponente.
