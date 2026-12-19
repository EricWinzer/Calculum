# App-Rahmen & Navigation

> Die app-weite Übersicht über **den Rahmen, in dem jedes Feature angezeigt wird** – Navigation,
> Layout-Bereiche und das Muster, das jede Seite wiederholt.
>
> - Erstellt von `/init`, freigegeben am 2026-12-17.
> - Verfeinert von `/architecture`, wenn ein Feature entworfen wird.
> - **Flughöhe:** Struktur, nicht Gestaltung. Farben, Schriften und Komponenten-Stil stehen in
>   `docs/design-system.md`; das Innere einer einzelnen Seite im `design.md` des jeweiligen Features.

## Zuständiges Feature

Owner: **PROJ-2 App-Rahmen & Navigation.** Änderungen am Rahmen laufen über `/refine PROJ-2`, nie
direkt im `design.md` eines anderen Features.

## Bereiche (Navigation)

| Bereich | Pfad | Was der Nutzer dort tut | Sichtbar für | Feature |
|---------|------|-------------------------|--------------|---------|
| **Rechnungen** (Startseite nach der Anmeldung) | `/rechnungen` | Rechnungen schreiben, ausstellen, drucken und auflisten | angemeldet | PROJ-4 (bis dahin Platzhalter aus PROJ-2) |
| **Kunden** | `/kunden` | Kunden anlegen und pflegen, USt-IdNr. prüfen | angemeldet | PROJ-3 (bis dahin Platzhalter aus PROJ-2) |
| **Firmendaten** | `/firmendaten` | eigene Angaben als Rechnungssteller pflegen | angemeldet | PROJ-1 |

**Weitere Seiten (nicht in der Navigation):**

| Seite | Pfad | Erreichbar über | Feature |
|-------|------|-----------------|---------|
| Anmelden | `/anmelden` | Startseite und jede geschützte Adresse ohne Anmeldung | PROJ-1 |
| Registrieren | `/registrieren` | Link auf der Anmeldeseite | PROJ-1 |
| Kunde anlegen | `/kunden/neu` | „Kunde anlegen“ in der Kundenliste, im Rahmen; Eintrag „Kunden“ bleibt aktiv | PROJ-3 |
| Kunde ansehen | `/kunden/<id>` | Zeile in der Kundenliste, im Rahmen; Eintrag „Kunden“ bleibt aktiv | PROJ-3 |
| Kunde ändern | `/kunden/<id>/bearbeiten` | „Bearbeiten“ am Kunden, im Rahmen; Eintrag „Kunden“ bleibt aktiv | PROJ-3 |
| Rechnung schreiben | `/rechnungen/neu` | „Rechnung schreiben“ in der Rechnungsliste, im Rahmen; Eintrag „Rechnungen“ bleibt aktiv | PROJ-4 |
| Rechnung ansehen | `/rechnungen/<id>` | Zeile in der Rechnungsliste, im Rahmen; Eintrag „Rechnungen“ bleibt aktiv | PROJ-4 |
| Druckansicht | `/rechnungen/<id>/druck` | „Drucken“ an einer Rechnung, ohne Rahmen (eigene Routengruppe `(druck)`, prüft die Anmeldung selbst) | PROJ-4 |
| Startseite | `/` | leitet angemeldet auf `/rechnungen` weiter, sonst auf `/anmelden` | PROJ-2 |
| Seite nicht gefunden | jede unbekannte Adresse | ohne Rahmen, mit Logo und „Zur Startseite“ | PROJ-2 |

Weitere Seiten des Anmeldeablaufs (z. B. „Passwort vergessen“) legt PROJ-1 fest.

## Layout-Bereiche

- **Sprunglink** „Zum Inhalt springen“ als erstes Ziel der Tab-Taste.
- **Seitenleiste (links):** oben das ARIES-Logo mit „Calculum“, darunter die Bereiche, unten das
  Kontomenü (angemeldete E-Mail, Darstellung System/Hell/Dunkel, Abmelden).
- **Keine durchgehende Kopfzeile:** Seitentitel und Hauptaktion stehen im Seitenkopf des Inhalts.
- **Hinweisleiste** oben im Inhalt: Solange die Firmendaten unvollständig sind, steht dort
  „Firmendaten vervollständigen, um Rechnungen auszustellen“ mit Link. Welche Angaben Pflicht sind,
  legt PROJ-1 fest. Jede Seite im Bereich bindet sie selbst ein, außer „Firmendaten“; sie lässt sich
  nicht schließen.
- **Inhalt:** die Oberfläche des jeweiligen Features.
- **Mobil (unter 768 px):** Die Seitenleiste wird zur Schublade; eine schmale Leiste oben trägt das
  Logo und den Knopf „Navigation öffnen“.

## Seitenmuster

- **Zugang:** Jede geschützte Seite und Aktion prüft die Anmeldung auf dem Server. Row Level Security
  schützt zusätzlich in der Datenbank.
- **Hinweisleiste:** als erstes Element jeder Seite im Bereich, außer „Firmendaten“.
- **Seitenkopf:** Titel, ein Satz Erklärung, Hauptaktion rechts (z. B. „Rechnung schreiben“).
  Browser-Tab: „Seitentitel · Calculum“.
- **Laden:** Skeleton in der Form des Inhalts.
- **Leer:** Symbol, ein Satz, passende Aktion.
- **Fehler:** in Klartext, was passiert ist, plus „Erneut versuchen“. Der Rahmen bleibt bedienbar.
- **Rückmeldungen:** Toasts unten rechts. Endgültige Aktionen (Löschen, Ausstellen) fragen vorher in
  einem Dialog nach.

## Anmeldezustände

- **Abgemeldet:** nur Anmelden und Registrieren, als Karte mit Logo darüber, ohne Navigation.
- **Angemeldet:** der volle Rahmen. Anmelde- und Registrierseite leiten auf die Startseite weiter.
  Nach der Registrierung geht es direkt zu `/firmendaten`.
- **Darstellung:** System/Hell/Dunkel gilt in jedem Zustand; der Browser merkt sich die Wahl.
  Gewählt wird im Kontomenü.
- **Rollen:** keine. Jedes Konto sieht nur seine eigenen Daten (ADR-002).

## Rahmen-Komponenten

Festgelegt in `/architecture PROJ-2`. Spätere Features nutzen diese Bausteine und bauen keine
eigenen:

| Baustein | Pfad | Wofür |
|----------|------|-------|
| Rahmen des geschützten Bereichs | `src/app/(geschuetzt)/layout.tsx` | Sprunglink, Seitenleiste, mobile Leiste, Hauptinhalt; jede neue Seite des Bereichs liegt darunter |
| Bereiche der Navigation | `src/features/rahmen/navigation.rules.ts` | Ein neuer Bereich ist ein Eintrag hier |
| Seitenkopf | `src/components/rahmen/seitenkopf.tsx` | Titel, Erklärung, Hauptaktion |
| Leerer Zustand | `src/components/rahmen/leerer-zustand.tsx` | Symbol, Satz, Aktion |
| Hinweisleiste | `src/features/rahmen/firmendaten-hinweis.tsx` | Firmendaten unvollständig |
| Fehler im Rahmen | `src/app/(geschuetzt)/error.tsx` | Klartext und „Erneut versuchen“ |
| Darstellung | `src/lib/darstellung/` | aktuelle Wahl lesen und ändern |
| Logo | `src/components/marke/logo.tsx` | Größen „normal“ und „klein“ |

---

_Lebendes Dokument. Wenn `/architecture` ein Feature entwirft, das einen Navigationseintrag, einen
Layout-Bereich oder ein neues Seitenmuster hinzufügt, aktualisiert es zuerst diese Übersicht.
Verhaltensänderungen am Rahmen laufen über `/refine PROJ-2`._
