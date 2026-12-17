# Datenmodell

> Die app-weite Übersicht, **welche Daten Calculum speichert und wie sie zusammenhängen** – der
> gemeinsame Bauplan, an den sich die Tabellen jedes Features halten.
>
> - Erstellt von `/init` (erster Gesamtentwurf: Entitäten und Beziehungen), freigegeben am 2026-12-17.
> - Verfeinert von `/architecture`, wenn ein Feature entworfen wird.
> - **Flughöhe:** Entitäten, Beziehungen und Zuständigkeit. Spaltentypen, Indizes und Fremdschlüssel
>   entscheidet jedes Feature in seinem `design.md`.

## Entitäten

| Entität | Was sie darstellt | Gehört / sichtbar für |
|---------|-------------------|-----------------------|
| **Konto** | Zugang mit E-Mail und Passwort, verwaltet von Supabase Auth (PROJ-1) | nur der Nutzer selbst |
| **Firmendaten** | der Rechnungssteller: Firmenname, Anschrift mit Land, Steuernummer und/oder USt-IdNr., Bankverbindung, Kontakt, Pflichtangaben für den Rechnungsfuß (z. B. Handelsregister). Bei der Registrierung leer angelegt (PROJ-1) | einmal je Konto; nur dessen Nutzer |
| **Kunde** | ein Rechnungsempfänger: Name bzw. Firma, Anschrift mit Land, optional USt-IdNr. und E-Mail. Dazu das Ergebnis der letzten USt-IdNr.-Prüfung mit Zeitpunkt (PROJ-3) | gehört genau einem Konto; nur dessen Nutzer |
| **Rechnung** | eine Rechnung an einen Kunden: Status (Entwurf / ausgestellt), Rechnungsnummer, Rechnungs- und Leistungsdatum, Zahlungsziel, Summen (netto, Umsatzsteuer je Satz, brutto). Ab dem Ausstellen mit einer Kopie der Firmen- und Kundendaten (PROJ-4) | gehört genau einem Konto; nur dessen Nutzer |
| **Rechnungsposition** | eine Zeile der Rechnung: Beschreibung, Menge, Einheit, Einzelpreis netto, Umsatzsteuersatz (PROJ-4) | gehört genau einer Rechnung; sichtbar wie diese |

Anmeldeversuche sind bewusst **keine** Entität: Der Server zählt Fehlversuche nur im Arbeitsspeicher,
höchstens 30 Minuten lang (PROJ-1).

## Beziehungen

- Zu jedem **Konto** gehören genau einmal **Firmendaten** sowie beliebig viele **Kunden** und
  **Rechnungen**. Kein Konto sieht Daten eines anderen; Row Level Security setzt das in der Datenbank
  durch (ADR-002).
- Jede **Rechnung** geht an genau einen **Kunden** desselben Kontos. Ein Kunde kann viele Rechnungen
  haben und lässt sich nicht löschen, solange eine Rechnung auf ihn verweist.
- Eine **Rechnung** hat eine oder mehrere **Rechnungspositionen**.
- **Entwurf → ausgestellt:** Ein Entwurf hat noch keine Nummer und lässt sich frei ändern und löschen.
  Ausstellen geht nur mit vollständigen Firmendaten. Dabei bekommt die Rechnung die nächste Nummer des
  Kontos und eine Kopie der Firmen- und Kundendaten. Danach ist sie unveränderbar; Korrekturen kommen
  später mit Storno.
- **Rechnungsnummern** sind je Konto eindeutig und fortlaufend. Das Format legt PROJ-4 fest.
- **E-Rechnung (PROJ-5):** entsteht aus einer ausgestellten Rechnung. Ob die XML gespeichert wird,
  entscheidet PROJ-5.

## Diagramm

```
Konto (Supabase Auth)
 ├── 1  Firmendaten
 ├── *  Kunde (letzte USt-IdNr.-Prüfung)
 │        └── *  Rechnung (Entwurf → ausgestellt)
 │                 └── 1..*  Rechnungsposition
 └── fortlaufende Rechnungsnummern
```

---

_Lebendes Dokument. Wenn `/architecture` ein Feature entwirft, das eine Entität einführt oder ändert,
aktualisiert es zuerst diese Übersicht._
