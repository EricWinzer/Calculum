---
description: Fasse die aktuelle Session zusammen, damit Du nahtlos weitermachen kannst.
allow-tools: Bash(git status:*), Bash(git diff --staged)
argument-hint: '[Wie willst du gleich weitermachen?]'
---

## Deine Aufgabe

Schreibe ein kompaktes Handoff-Dokument für die aktuelle Konversation.
Speichere es als `handoff.md` im Projektordner und dort im Unter-Ordner docs.

Enthalten sein soll:

- Was bisher gemacht wurde (Keine Duplikate von Dateien, die bereits existieren)
- Offene Punkte und nächste Schritte
- Wichtiger Kontext, der in der nächsten Session relevant sein wird
- Entscheidungen, die getroffen wurden

Ergänze das Dokument durch geänderte Code-Dateien bzw. wichtige Änderungen, die Du durchgeführt hast. Führe dazu die folgenden Befehle aus.

Dokumentiere eine Zeitleiste und prüfe bei bestehender `handoff.md`-Datei die Aktualität. Eine bereits bestehende Information wird von der neueren Version dieser Information überschrieben.

## Führe diese Befehle aus

```bash
git status
git diff --staged
```

## So geht es weiter

Wenn der Nutzer ein Argument mitgegeben hat, dann richte das Handoff-Dokument bitte auf die nächste Aufgabe aus.
**$ARGUMENTS**
