# PROJ-1 Tasks

> Erzeugt von `/tasks` aus `spec.md` und `design.md`, freigegeben am 2026-12-17.
> `[P]` = parallel baubar: Die Dateien sind innerhalb der Ebene mit keiner anderen `[P]`-Aufgabe geteilt.
> Die Ebenen laufen **nacheinander**. `[user]` = Einstellung, die nur Eric vornehmen kann.
> `[user go-live]` = braucht die spätere Betriebsadresse, blockiert `/qa` nicht.

## Ebene 1 — Fundament

- [x] U1 [user]  Supabase: E-Mail-Bestätigung ausschalten  · where: Supabase → Authentication → Sign In / Providers → Email → „Confirm email“ = aus  · → AC-1
- [x] U2 [user]  Supabase: Mindestlänge Passwort 10, keine Zeichenregeln  · where: Supabase → Authentication → Sign In / Providers → Email  · → AC-2
- [x] U3 [user]  Cloudflare: Turnstile-Widget anlegen  · where: Cloudflare → Turnstile → Widget „Calculum“, Hostname `localhost`, Modus „Managed“  · → AC-7
- [x] U4 [user]  Supabase: CAPTCHA aktivieren  · where: Supabase → Authentication → Attack Protection → Enable CAPTCHA protection, Anbieter Turnstile, Secret Key aus U3  · → AC-1, AC-4, AC-7
- [x] U5 [user]  Turnstile-Site-Key eintragen  · where: `.env.local` → `NEXT_PUBLIC_TURNSTILE_SITE_KEY` = Site Key aus U3  · → AC-1, AC-4
- [x] U6 [user]  Supabase CLI verknüpfen  · where: Terminal: `supabase login`, `supabase link --project-ref <ref>`  · → AC-1, AC-14
- [x] T1  `supabase init` (`.temp/` von Git ausgeschlossen), Migration `firmendaten` mit Row Level Security, zwei Richtlinien und Trigger `konto_angelegt`; in das eine Projekt einspielen (ADR-001)  · files: supabase/config.toml, supabase/.gitignore, supabase/migrations/<zeit>_firmendaten.sql  · → AC-1, AC-14
- [x] T2 [P]  Formatprüfungen IBAN und USt-IdNr., Länderliste, mit Tests  · files: src/lib/formate/iban.rules.ts, src/lib/formate/ust-idnr.rules.ts, src/lib/formate/laender.rules.ts, src/lib/formate/iban.rules.test.ts, src/lib/formate/ust-idnr.rules.test.ts  · → AC-12, EC-7
- [x] T3 [P]  Farb-Tokens, Schriften Inter und JetBrains Mono, Sprache `de`, Toaster, Logo, Fehlerseite  · files: src/app/layout.tsx, src/app/globals.css, src/app/error.tsx, src/components/marke/logo.tsx  · → AC-1, AC-4, EC-3
- [x] T4 [P]  Sitzung auffrischen, Zeitlimit 10 Sekunden, `angemeldetenNutzerHolen()`  · files: src/lib/supabase/server.ts, src/lib/supabase/sitzung.ts, src/lib/auth/zugang.ts  · → AC-8, AC-10, EC-3, EC-5
- [x] T5  Paket `@marsidev/react-turnstile`, Variablenname in der Beispieldatei, Sicherheits-Header  · files: package.json, package-lock.json, .env.local.example, next.config.ts  · → AC-4, AC-7

## Ebene 2 — Regeln

- [x] T6 [P]  Eingabeschema und Meldungstexte für das Konto, mit Test  · files: src/features/konto/konto.schema.ts, src/features/konto/konto.rules.ts, src/features/konto/konto.schema.test.ts  · → AC-2, AC-3, AC-5, EC-2
- [x] T7 [P]  Anmeldesperre: Regel und Zähler im Arbeitsspeicher, mit Tests  · files: src/features/konto/anmeldesperre.rules.ts, src/features/konto/anmeldesperre.ts, src/features/konto/anmeldesperre.rules.test.ts, src/features/konto/anmeldesperre.test.ts  · → AC-6, EC-2
- [x] T8 [P]  Firmendaten: Schema und fehlende Pflichtangaben, mit Tests  · files: src/features/firmendaten/firmendaten.schema.ts, src/features/firmendaten/firmendaten.rules.ts, src/features/firmendaten/firmendaten.schema.test.ts, src/features/firmendaten/firmendaten.rules.test.ts  · → AC-11, AC-12, AC-13, EC-7

## Ebene 3 — Server

- [x] T9 [P]  Server Actions `registrieren`, `anmelden`, `abmelden`, mit Test  · files: src/features/konto/konto.actions.ts, src/features/konto/konto.actions.test.ts  · → AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-10, EC-1, EC-3, EC-4
- [x] T10 [P]  Firmendaten laden und speichern (Datenzugriff und Server Action)  · files: src/features/firmendaten/firmendaten.data.ts, src/features/firmendaten/firmendaten.actions.ts  · → AC-11, AC-12, AC-14, EC-5, EC-6
- [x] T11 [P]  Proxy mit Weiterleitungen und Startseite  · files: src/proxy.ts, src/app/page.tsx  · → AC-8, AC-9

## Ebene 4 — Formulare

- [x] T12 [P]  Anmelde- und Registrierformular, Turnstile-Feld, Abmeldeknopf  · files: src/features/konto/anmelde-formular.tsx, src/features/konto/registrier-formular.tsx, src/features/konto/turnstile-feld.tsx, src/features/konto/abmelden-knopf.tsx  · → AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-10, EC-1, EC-3, EC-4
- [x] T13 [P]  Firmendaten-Formular  · files: src/features/firmendaten/firmendaten-formular.tsx  · → AC-11, AC-12, AC-13, EC-6, EC-7

## Ebene 5 — Seiten

- [x] T14 [P]  Öffentlicher Bereich: Layout mit Karte, Anmelde- und Registrierseite  · files: src/app/(oeffentlich)/layout.tsx, src/app/(oeffentlich)/anmelden/page.tsx, src/app/(oeffentlich)/registrieren/page.tsx  · → AC-1, AC-4, AC-9
- [x] T15 [P]  Geschützter Bereich: vorläufiger Rahmen und Firmendatenseite  · files: src/app/(geschuetzt)/layout.tsx, src/app/(geschuetzt)/firmendaten/page.tsx  · → AC-8, AC-10, AC-11, AC-13
- [ ] U7 [user go-live]  Hostname der NAS in Turnstile ergänzen  · where: Cloudflare → Turnstile → Widget „Calculum“ → Hostnames = Adresse der App auf der NAS  · → AC-7
- [ ] U8 [user go-live]  Reverse-Proxy auf der NAS ergänzt `X-Forwarded-For`; die App ist nur über ihn erreichbar  · where: Proxy der NAS → Weiterleitung zur App  · → AC-6
