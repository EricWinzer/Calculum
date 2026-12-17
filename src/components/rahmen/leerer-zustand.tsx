import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

// Leerer Zustand: Symbol, ein Satz, optional eine passende Aktion.
export function LeererZustand({
  symbol: Symbol,
  text,
  aktion,
}: {
  symbol: LucideIcon
  text: string
  aktion?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed px-6 py-16 text-center">
      <Symbol aria-hidden className="size-10 text-muted-foreground" />
      <p className="text-sm text-muted-foreground">{text}</p>
      {aktion}
    </div>
  )
}
