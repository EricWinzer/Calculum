# Feature Index

> Central tracking for all features. Updated by skills automatically.

## Status Legend
- **Roadmap** - `/init` done, feature identified in feature map, no spec file yet
- **Mapped** - already built before the kit arrived; proposed by `/map`, confirmed at `/init`, no spec folder yet — `/reverse-spec` writes it
- **Spec'd** - `/reverse-spec` done: runs in production, criteria confirmed, not yet verified — `/qa` closes that gap
- **Planned** - `/write-spec` done, full spec written, architecture not yet designed
- **Architected** - `/architecture` done, tech design approved, ready to build
- **Tasked** - `/tasks` done, tasks.md approved, ready to build
- **In Progress** - `/build` active or completed, not yet in QA
- **In Review** - `/qa` active, testing in progress
- **Approved** - `/qa` passed, no critical/high bugs, ready to deploy
- **Deployed** - `/deploy` done, live in production
- **Merged** - spec folded into another feature by `/refine`; the Spec cell names it, the folder lies in `features/archive/`

## Features

> The **Spec** column links to the feature **folder** (`features/PROJ-X-name/`), not a single file. Each folder contains `spec.md`, `design.md`, `tasks.md`, and `qa-report.md`.
>
> **A row is never a log.** This file is loaded into every session. What was built, fixed, measured or decided goes into the feature's folder (`design.md`, `qa-report.md`) and the commit — here only the status changes.
>
> **Feature** is the name only — two to four words, the way you would say it ("User accounts & login", "Kanban board"). **Description** is one sentence of what it does. Priority and dependencies are not columns: they are the **build order** line under the table, and it is the only place they live — there is no second roadmap table anywhere else.

| ID | Feature | Description | Status | Spec | Created |
|----|---------|-------------|--------|------|---------|
| PROJ-1 | Benutzerkonto & Login | Nutzer registrieren sich mit E-Mail und Passwort, melden sich an und pflegen ihre Firmendaten; nur Angemeldete sehen den geschützten Bereich. | Approved | [PROJ-1-benutzerkonto-login](PROJ-1-benutzerkonto-login/) | 2026-12-17 |
| PROJ-2 | App-Rahmen & Navigation | Gemeinsamer Rahmen mit Logo, Navigation (Rechnungen, Kunden, Firmendaten), Hell/Dunkel und einheitlichem Seitenaufbau. | Approved | [PROJ-2-app-rahmen-navigation](PROJ-2-app-rahmen-navigation/) | 2026-12-17 |
| PROJ-3 | Kunden & USt-IdNr.-Prüfung | Nutzer legen ihre Kunden an, pflegen sie und prüfen deren USt-IdNr. über den EU-Dienst VIES. | In Progress | [PROJ-3-kunden-ustidnr-pruefung](PROJ-3-kunden-ustidnr-pruefung/) | 2026-12-17 |
| PROJ-4 | Rechnung schreiben | Nutzer schreiben Rechnungen mit Positionen; die App rechnet Summen und Umsatzsteuer, vergibt die Rechnungsnummer, listet die Rechnungen und zeigt sie als Druckansicht. | Roadmap | — | 2026-12-17 |
| PROJ-5 | E-Rechnung-Download | Eine Rechnung wird über die ZUGFeRD-API als E-Rechnung (XML nach EN 16931) erzeugt und lokal als Datei gespeichert. | Roadmap | — | 2026-12-17 |

**Build order:** P0 (MVP): PROJ-1 → PROJ-2 → PROJ-3 → PROJ-4 · P1: PROJ-5 (braucht PROJ-4 und „Rechnung erzeugen“ in der ZUGFeRD-API)

<!-- Add features above this line -->

## Deployments

> One line per release, written by `/deploy` — **the single deployment record**: tag · date · production URL · the features it shipped. `/security-check` reads the production URL here, `/audit` expects every Deployed feature on one line. A feature that was live before the kit arrived (reconstructed from code) gets its line from `/qa`: `live before the kit — verified by /qa on <date> · PROJ-X`.

- _v1.0.0 · 2026-01-31 · https://app.example.com · PROJ-1, PROJ-2_

## Next Available ID: PROJ-6
