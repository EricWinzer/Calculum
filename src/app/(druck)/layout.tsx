import { angemeldetenNutzerHolen } from '@/lib/auth/zugang'

// Seitengröße und Ränder gelten nur in der Druckansicht, nicht in globals.css (AC-10). Beim Druck ist der Grund
// immer weiß, auch wenn die App gerade dunkel dargestellt wird.
const DRUCKSTIL = `
@page { size: A4; margin: 20mm 18mm; }
@media print { html, body { background: #fff; } }
`

// Druckansicht ohne Rahmen (docs/app-shell.md, Entscheidung 22): keine Navigation, keine Hinweisleiste.
// Das Layout prüft die Anmeldung selbst, wie das Layout des geschützten Bereichs.
export default async function DruckLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  await angemeldetenNutzerHolen()

  return (
    <>
      {/* Ohne „href“ und „precedence“ bleibt der Stil an dieser Stelle und verschwindet mit der Druckansicht. */}
      <style>{DRUCKSTIL}</style>
      <main
        id="inhalt"
        className="mx-auto flex w-full max-w-[calc(210mm+2rem)] flex-col gap-6 px-4 py-6 sm:py-10 print:max-w-none print:p-0"
      >
        {children}
      </main>
    </>
  )
}
