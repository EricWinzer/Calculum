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
| **Kunde** | ein Rechnungsempfänger, entweder Unternehmen oder Privatperson (Art nach dem Anlegen fest): Name bzw. Firma, Anschrift mit Land, optional E-Mail; bei Unternehmen optional eine USt-IdNr. (PROJ-3) | gehört genau einem Konto; nur dessen Nutzer |
| **USt-IdNr.-Prüfung** | ein Eintrag im Prüfverlauf eines Unternehmenskunden: Zeitpunkt des VIES-Abrufs, geprüfte Nummer, Ergebnis (gültig, ungültig, nicht prüfbar) und bei „nicht prüfbar“ der Grund. Unveränderlich; der aktuelle Status eines Kunden wird daraus berechnet (PROJ-3) | gehört genau einem Kunden; sichtbar wie dieser |
| **Rechnung** | eine Rechnung an einen Kunden: Rechnungsnummer, Rechnungs- und Leistungsdatum, Zahlungsziel, Summen (netto, Umsatzsteuer je Satz, brutto) und eine feste Kopie der Firmen- und Kundendaten. Sie wird beim Erstellen sofort ausgestellt (kein Entwurf) und ist danach unveränderbar (PROJ-4) | gehört genau einem Konto; nur dessen Nutzer |
| **Rechnungsposition** | eine Zeile der Rechnung: Beschreibung, Menge, Einheit, Einzelpreis netto, Umsatzsteuersatz, Zeilensumme (PROJ-4) | gehört genau einer Rechnung; sichtbar wie diese |

Anmeldeversuche sind bewusst **keine** Entität: Der Server zählt Fehlversuche nur im Arbeitsspeicher,
höchstens 30 Minuten lang (PROJ-1).

## Beziehungen

- Zu jedem **Konto** gehören genau einmal **Firmendaten** sowie beliebig viele **Kunden** und
  **Rechnungen**. Kein Konto sieht Daten eines anderen; Row Level Security setzt das in der Datenbank
  durch (ADR-002).
- Jede **Rechnung** geht an genau einen **Kunden** desselben Kontos. Ein Kunde kann viele Rechnungen
  haben und lässt sich nicht löschen, solange eine Rechnung auf ihn verweist (PROJ-4 setzt das mit einem
  festen Bezug der Rechnung auf den Kunden um, der das Löschen des Kunden verhindert; PROJ-3 zeigt die Ablehnung an).
- Ein **Kunde** hat beliebig viele **USt-IdNr.-Prüfungen**. Sie lassen sich nicht ändern und einzeln nicht
  löschen; sie verschwinden nur zusammen mit dem Kunden.
- Eine **Rechnung** hat eine oder mehrere **Rechnungspositionen**.
- **Erstellen = Ausstellen:** Es gibt keinen Entwurf. Beim Erstellen bekommt die Rechnung sofort die nächste
  Nummer des Kontos und eine Kopie der Firmen- und Kundendaten; das geht nur mit vollständigen Firmendaten.
  Danach ist sie unveränderbar und für Nutzer nicht löschbar; Korrekturen kommen später mit Storno. Eine
  Rechnung entsteht oder entsteht nicht, nie halb.
- **Rechnungsnummern** sind je Konto eindeutig und fortlaufend, im Format JJJJNNNN je Konto und Jahr des
  Rechnungsdatums (z. B. 20260001); PROJ-4 legt das fest.
- **E-Rechnung (PROJ-5):** entsteht aus einer ausgestellten Rechnung. Ob die XML gespeichert wird,
  entscheidet PROJ-5.

## Diagramm

```
Konto (Supabase Auth)
 ├── 1  Firmendaten
 ├── *  Kunde (Unternehmen oder Privatperson)
 │        ├── *  USt-IdNr.-Prüfung (Verlauf, nur Unternehmen)
 │        └── *  Rechnung (beim Erstellen ausgestellt, unveränderbar)
 │                 └── 1..*  Rechnungsposition
 └── fortlaufende Rechnungsnummern
```

---

_Lebendes Dokument. Wenn `/architecture` ein Feature entwirft, das eine Entität einführt oder ändert,
aktualisiert es zuerst diese Übersicht._
