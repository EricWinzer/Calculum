'use client'

import { PlusIcon, Trash2Icon } from 'lucide-react'
import { Controller, useFieldArray, useFormContext, useWatch } from 'react-hook-form'
import { FeldFehler } from '@/components/formular/feld-fehler'
import { Button } from '@/components/ui/button'
import { Field, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  POSITIONEN_MAX,
  STEUERSAETZE,
  euroAnzeige,
  mengeLesen,
  preisLesen,
  steuersatzAnzeige,
  zeilensumme,
} from './rechnung.rules'
import { LEERE_POSITION, type PositionEingabe, type RechnungEingabe } from './rechnung.schema'

const STEUERAUSWAHL = STEUERSAETZE.map((satz) => ({ value: String(satz), label: steuersatzAnzeige(satz) }))
const LISTENFEHLER_ID = 'positionen-fehler'
const GRENZE_ID = 'positionen-grenze'

type Textfeld = Exclude<keyof PositionEingabe, 'steuersatz'>

// Kennung eines Felds, z. B. „positionen-0-menge“; die Fehlermeldung darunter hängt „-fehler“ an.
function feldId(index: number, feld: keyof PositionEingabe | 'summe') {
  return `positionen-${index}-${feld}`
}

// Summe netto einer Position aus den getippten Werten (AC-5), kaufmännisch auf den Cent gerundet (EC-6).
// Solange Menge oder Preis nicht lesbar sind, steht „–“ statt einer Zahl.
function summeAnzeige(position: PositionEingabe | undefined): string {
  const menge = position ? mengeLesen(position.menge) : null
  const preis = position ? preisLesen(position.einzelpreis) : null
  return menge === null || preis === null ? '–' : euroAnzeige(zeilensumme(menge, preis))
}

// Positionen der Rechnung (AC-4): mindestens eine, höchstens 50. Das Formular legt den FormProvider
// darum; geprüft wird nur über das Schema im Resolver des Formulars, hier nicht.
export function PositionenEditor() {
  const {
    control,
    register,
    setFocus,
    formState: { errors },
  } = useFormContext<RechnungEingabe>()
  const { fields, append, remove } = useFieldArray({ control, name: 'positionen' })
  const werte = useWatch({ control, name: 'positionen' })

  const voll = fields.length >= POSITIONEN_MAX
  const nurEine = fields.length <= 1
  // Fehler der ganzen Liste: neben Feldfehlern legt der Resolver sie unter „root“ ab, sonst direkt.
  const listenfehler = errors.positionen?.root?.message ?? errors.positionen?.message

  const entfernen = (index: number) => {
    remove(index)
    // Der Fokus soll nicht mit dem Knopf verschwinden: auf die Beschreibung der Nachbarposition.
    setFocus(`positionen.${Math.max(index - 1, 0)}.beschreibung`)
  }

  const textfeld = (
    index: number,
    feld: Textfeld,
    label: string,
    optionen: { className?: string; zahl?: boolean } = {},
  ) => {
    const id = feldId(index, feld)
    const meldung = errors.positionen?.[index]?.[feld]?.message
    return (
      <Field data-invalid={!!meldung} className={`min-w-0 ${optionen.className ?? ''}`}>
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        <Input
          id={id}
          inputMode={optionen.zahl ? 'decimal' : undefined}
          autoComplete="off"
          aria-invalid={!!meldung}
          aria-describedby={meldung ? `${id}-fehler` : undefined}
          className={`h-9 ${optionen.zahl ? 'text-right tabular-nums' : ''}`}
          {...register(`positionen.${index}.${feld}`)}
        />
        <FeldFehler id={`${id}-fehler`} meldung={meldung} />
      </Field>
    )
  }

  const steuersatzfeld = (index: number) => {
    const id = feldId(index, 'steuersatz')
    const meldung = errors.positionen?.[index]?.steuersatz?.message
    return (
      <Field data-invalid={!!meldung} className="min-w-0">
        <FieldLabel htmlFor={id}>Steuersatz</FieldLabel>
        <Controller
          control={control}
          name={`positionen.${index}.steuersatz`}
          render={({ field }) => (
            <Select items={STEUERAUSWAHL} value={field.value} onValueChange={(wert) => field.onChange(wert ?? '')}>
              <SelectTrigger
                id={id}
                ref={field.ref}
                onBlur={field.onBlur}
                aria-invalid={!!meldung}
                aria-describedby={meldung ? `${id}-fehler` : undefined}
                className="w-full data-[size=default]:h-9"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent alignItemWithTrigger={false}>
                {STEUERAUSWAHL.map(({ value, label }) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
        <FeldFehler id={`${id}-fehler`} meldung={meldung} />
      </Field>
    )
  }

  return (
    // Container-Abfragen statt Bildschirmbreite: Die Karte ist neben der Seitenleiste schmaler als das Fenster.
    <div className="@container flex flex-col gap-5">
      <div className="flex flex-col divide-y">
        {fields.map((field, index) => (
          <div key={field.id} className="py-5 first:pt-0 last:pb-0">
            <FieldSet className="min-w-0">
              <FieldLegend variant="label">Position {index + 1}</FieldLegend>
              {/* Schmal untereinander, mittel zwei Spalten, breit Beschreibung oben und der Rest in einer Reihe. */}
              <div className="grid gap-x-4 gap-y-5 @sm:grid-cols-2 @3xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.25fr)_minmax(0,1fr)_minmax(0,1fr)_auto]">
                {textfeld(index, 'beschreibung', 'Beschreibung', { className: '@sm:col-span-full' })}
                {textfeld(index, 'menge', 'Menge', { zahl: true })}
                {textfeld(index, 'einheit', 'Einheit')}
                {textfeld(index, 'einzelpreis', 'Einzelpreis netto (€)', { zahl: true })}
                {steuersatzfeld(index)}
                <dl className="flex min-w-0 items-center justify-between gap-2 @sm:flex-col @sm:items-stretch">
                  <dt className="text-sm leading-snug font-medium">Summe netto</dt>
                  {/* Sehr große Beträge brechen um, statt in den Nachbarknopf zu laufen. */}
                  <dd
                    id={feldId(index, 'summe')}
                    className="flex min-h-9 min-w-0 items-center justify-end text-right text-sm tabular-nums wrap-anywhere"
                  >
                    {summeAnzeige(werte?.[index])}
                  </dd>
                </dl>
                <div className="flex flex-col items-end gap-2">
                  {/* Platzhalter in Höhe einer Beschriftung, damit der Knopf auf Höhe der Felder steht. */}
                  <span aria-hidden className="invisible hidden text-sm leading-snug @sm:block">
                    {'\u00a0'}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    disabled={nurEine}
                    aria-label={`Position ${index + 1} entfernen`}
                    onClick={() => entfernen(index)}
                  >
                    <Trash2Icon data-icon="inline-start" />
                    Entfernen
                  </Button>
                </div>
              </div>
            </FieldSet>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          variant="outline"
          size="lg"
          disabled={voll}
          aria-describedby={voll ? GRENZE_ID : undefined}
          onClick={() => append({ ...LEERE_POSITION })}
        >
          <PlusIcon data-icon="inline-start" />
          Position hinzufügen
        </Button>
        {voll && (
          <p id={GRENZE_ID} className="text-sm text-muted-foreground">
            Höchstens {POSITIONEN_MAX} Positionen.
          </p>
        )}
      </div>
      <FeldFehler id={LISTENFEHLER_ID} meldung={listenfehler} />
    </div>
  )
}
