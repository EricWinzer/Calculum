import { CircleCheckIcon, CircleDashedIcon, CircleXIcon, MinusIcon, TriangleAlertIcon } from 'lucide-react'
import type { ComponentType } from 'react'
import { Badge } from '@/components/ui/badge'
import { STATUS_TEXT, type Status } from './kunden.rules'

type Darstellung = {
  symbol: ComponentType<{ 'aria-hidden'?: boolean }>
  variante: 'destructive' | 'outline'
  klasse?: string
}

// Immer Symbol und Text, nie nur Farbe (docs/design-system.md → Status-Badges).
const DARSTELLUNG: Record<Status, Darstellung> = {
  gueltig: { symbol: CircleCheckIcon, variante: 'outline', klasse: 'border-transparent bg-success/10 text-success' },
  ungueltig: { symbol: CircleXIcon, variante: 'destructive' },
  nicht_pruefbar: { symbol: TriangleAlertIcon, variante: 'outline', klasse: 'border-transparent bg-warning/10 text-warning' },
  noch_nicht_geprueft: { symbol: CircleDashedIcon, variante: 'outline', klasse: 'text-muted-foreground' },
  keine: { symbol: MinusIcon, variante: 'outline', klasse: 'text-muted-foreground' },
}

export function UstIdnrStatus({ status }: { status: Status }) {
  const { symbol: Symbol, variante, klasse } = DARSTELLUNG[status]
  return (
    <Badge variant={variante} className={klasse}>
      <Symbol aria-hidden />
      {STATUS_TEXT[status]}
    </Badge>
  )
}
