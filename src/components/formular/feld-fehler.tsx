import { CircleAlertIcon } from 'lucide-react'
import { FieldError } from '@/components/ui/field'

// Fehlermeldung mit Symbol unter einem Formularfeld (Design-System).
export function FeldFehler({ id, meldung }: { id: string; meldung?: string }) {
  if (!meldung) return null
  return (
    <FieldError id={id}>
      <span className="flex items-start gap-1.5">
        <CircleAlertIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
        {meldung}
      </span>
    </FieldError>
  )
}
