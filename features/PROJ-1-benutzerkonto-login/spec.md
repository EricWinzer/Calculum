# PROJ-1: Benutzerkonto & Login

## Abhängigkeiten
- Keine

## User Stories
- Als Selbstständiger möchte ich mich mit E-Mail und Passwort registrieren, um Calculum sofort zu nutzen.
- Als Nutzer möchte ich mich an- und abmelden, damit nur ich an meine Daten komme.
- Als Nutzer möchte ich meine Firmendaten einmal pflegen, damit sie auf jeder Rechnung stehen.
- Als Nutzer möchte ich, dass kein anderes Konto meine Daten sehen oder ändern kann.

## Nicht enthalten
- Passwort vergessen und E-Mail-Bestätigung (brauchen einen eigenen Mailversand)
- Passwort oder E-Mail ändern, Konto löschen
- Zwei-Faktor-Anmeldung, Anmeldung über Google und andere, Einladungscode
- Eigenes Logo auf Rechnungen
- Navigation und App-Rahmen (PROJ-2)
- Abfrage bei VIES (PROJ-3)

## Akzeptanzkriterien

### Registrierung und Anmeldung
- [ ] **AC-1** — Angenommen die E-Mail ist noch nicht registriert, wenn der Nutzer sich mit gültiger E-Mail, gültigem Passwort und bestandenem CAPTCHA registriert, dann ist er sofort angemeldet, im geschützten Bereich und hat leere Firmendaten.
- [ ] **AC-2** — Angenommen das Passwort hat weniger als 10 Zeichen, wenn er das Registrierungsformular abschickt, dann entsteht kein Konto und die Mindestlänge wird genannt.
- [ ] **AC-3** — Angenommen die E-Mail ist schon registriert, wenn sich jemand damit registriert, dann entsteht kein zweites Konto und es erscheint „Registrierung nicht möglich“ mit Link zur Anmeldung.
- [ ] **AC-4** — Angenommen ein Konto existiert, wenn der Nutzer sich mit richtigen Daten und bestandenem CAPTCHA anmeldet, dann gelangt er in den geschützten Bereich.
- [ ] **AC-5** — Angenommen die E-Mail ist unbekannt oder das Passwort falsch, wenn er sich anmeldet, dann erscheint in beiden Fällen dieselbe Meldung.
- [ ] **AC-6** — Angenommen es gab 5 Fehlversuche für dieselbe E-Mail innerhalb von 15 Minuten, wenn ein weiterer Versuch folgt, dann wird er 15 Minuten lang abgelehnt, auch mit richtigem Passwort, und die Wartezeit wird genannt.
- [ ] **AC-7** — Angenommen ein Skript hat kein gültiges CAPTCHA, wenn es Registrierung oder Anmeldung aufruft, auch direkt bei Supabase, dann wird der Aufruf abgelehnt.

### Zugang
- [ ] **AC-8** — Angenommen niemand ist angemeldet, wenn eine geschützte Adresse aufgerufen wird, dann erscheint die Anmeldeseite ohne geschützte Inhalte.
- [ ] **AC-9** — Angenommen der Nutzer ist angemeldet, wenn er die Anmelde- oder Registrierseite aufruft, dann wird er in den geschützten Bereich geleitet.
- [ ] **AC-10** — Angenommen der Nutzer ist angemeldet, wenn er sich abmeldet, dann sind geschützte Seiten erst nach neuer Anmeldung erreichbar.

### Firmendaten
- [ ] **AC-11** — Angenommen alle Pflichtfelder sind gültig (Firmenname, Straße, PLZ, Ort, Land, Steuernummer oder USt-IdNr., IBAN), wenn der Nutzer speichert, dann werden die Daten übernommen, bestätigt und beim nächsten Öffnen angezeigt. Freiwillig sind BIC, Name der Bank, Telefon, Kontakt-E-Mail und Fußzeile.
- [ ] **AC-12** — Angenommen ein Pflichtfeld fehlt oder IBAN bzw. USt-IdNr. sind falsch aufgebaut, wenn er speichert, dann wird nichts gespeichert, jedes betroffene Feld markiert und die Eingaben bleiben stehen.
- [ ] **AC-13** — Angenommen die Firmendaten sind unvollständig, wenn er die Seite öffnet, dann sieht er, welche Pflichtangaben fehlen.
- [ ] **AC-14** — Angenommen Konto A hat Firmendaten, wenn Konto B oder ein Unangemeldeter sie lesen oder ändern will, auch direkt bei Supabase, dann erhält er nichts und nichts ändert sich.

## Randfälle
- **EC-1** — Angenommen das Registrierungsformular ist ausgefüllt, wenn es doppelt abgeschickt wird, dann entsteht nur ein Konto.
- **EC-2** — Angenommen ein Konto existiert, wenn die E-Mail mit anderer Groß-/Kleinschreibung oder Leerzeichen am Rand eingegeben wird, dann zählt sie für Konto und Sperre als dieselbe Adresse.
- **EC-3** — Angenommen Supabase ist nicht erreichbar (z. B. pausiert), wenn der Nutzer ein Formular abschickt, dann erscheint eine verständliche Meldung mit „Erneut versuchen“.
- **EC-4** — Angenommen das CAPTCHA lädt nicht oder ist abgelaufen, wenn der Nutzer das Formular nutzt, dann erscheint ein Hinweis und das CAPTCHA lässt sich neu laden.
- **EC-5** — Angenommen die Sitzung ist abgelaufen, wenn der Nutzer Firmendaten speichert, dann wird nichts gespeichert und die Anmeldeseite erscheint.
- **EC-6** — Angenommen die Firmendaten sind in zwei Tabs geöffnet, wenn nacheinander gespeichert wird, dann gilt der zuletzt gespeicherte Stand.
- **EC-7** — Angenommen eine gültige IBAN enthält Leerzeichen oder Kleinbuchstaben, wenn gespeichert wird, dann wird sie angenommen und einheitlich gespeichert.

## Offene Fragen
- [x] Ob die Sperre aus AC-6 auch für Aufrufe direkt bei Supabase durchsetzbar ist, klärt `/architecture`. → Im Free Plan nicht; siehe `design.md` → Ausnahme SEC-04.

## Entscheidungsprotokoll

### Produktentscheidungen
| Entscheidung | Begründung | Datum |
|---|---|---|
| E-Mail-Bestätigung aus | Der eingebaute Mailversand erreicht nur Teammitglieder; der Prüfer könnte sich nicht registrieren | 2026-12-17 |
| Kein „Passwort vergessen“ | Kein eigener Mailversand; ein Passwort setzt bei Bedarf der Entwickler per Admin-Schnittstelle neu | 2026-12-17 |
| Sperre nach 5 Versuchen für 15 Minuten | Schutz vor Raten; in Kauf genommen: Dritte können eine Adresse 15 Minuten sperren | 2026-12-17 |
| Offene Registrierung mit Turnstile-CAPTCHA | Die Prüfung verlangt Selbstregistrierung; ein API-Key oder Einladungscode passt dafür nicht | 2026-12-17 |
| Passwort mindestens 10 Zeichen, keine Zeichenregeln, keine Leak-Prüfung | Länge schützt besser; die Leak-Prüfung ist kostenpflichtig | 2026-12-17 |
| AC-3 verrät indirekt, dass eine Adresse vergeben ist | Ohne E-Mail-Bestätigung nicht vermeidbar | 2026-12-17 |
| Pflicht- und freiwillige Firmendaten wie in AC-11 | Angaben für Rechnung und spätere E-Rechnung | 2026-12-17 |
