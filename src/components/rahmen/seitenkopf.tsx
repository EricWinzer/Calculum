import type { ReactNode } from 'react'

// Seitenkopf jeder Seite im Rahmen: Titel, ein Satz Erklärung, optional die Hauptaktion rechts.
export function Seitenkopf({
  titel,
  beschreibung,
  aktion,
}: {
  titel: string
  beschreibung: string
  aktion?: ReactNode
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0 [overflow-wrap:anywhere] [word-break:break-word]">
        <h1 className="text-2xl font-semibold">{titel}</h1>
        <p className="text-sm text-muted-foreground">{beschreibung}</p>
      </div>
      {aktion}
    </div>
  )
}
