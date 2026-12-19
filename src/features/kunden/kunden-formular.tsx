'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { unstable_rethrow, useRouter } from 'next/navigation'
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { FeldFehler } from '@/components/formular/feld-fehler'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button, buttonVariants } from '@/components/ui/button'
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { LAENDER } from '@/lib/formate/laender.rules'
import { kundeAendern, kundeAnlegen } from './kunden.actions'
import { KUNDENART_TEXT, type Kundenart } from './kunden.rules'
import { kundeSchema, type Kunde, type KundeEingabe } from './kunden.schema'

const LANDAUSWAHL = LAENDER.map(({ code, name }) => ({ value: code, label: name }))
const DIENSTFEHLER = 'Der Dienst ist gerade nicht erreichbar. Bitte gleich erneut versuchen.'
const GEDROSSELT = 'Zu viele Prüfungen, bitte in einer Minute erneut versuchen.'
const KUNDE_FEHLT = 'Dieser Kunde existiert nicht mehr.'
const NICHT_ABGESCHLOSSEN = 'Die USt-IdNr. ließ sich nicht prüfen. Bitte auf der Kundenseite erneut prüfen.'

// Die Kundenart wählt man nur beim Anlegen; beim Ändern steht sie fest (AC-10).
export function KundenFormular({ anfang, kundeId }: { anfang: KundeEingabe; kundeId?: string }) {
  const router = useRouter()
  const [dienstfehler, setDienstfehler] = useState<string | null>(null)
  const [kundeFehlt, setKundeFehlt] = useState(false)
  const [laeuft, starten] = useTransition()
  const {
    register,
    control,
    handleSubmit,
    getValues,
    setValue,
    setError,
    formState: { errors },
  } = useForm<KundeEingabe, unknown, Kunde>({
    resolver: zodResolver(kundeSchema),
    defaultValues: anfang,
  })

  const kundenart = useWatch({ control, name: 'kundenart' })
  const nummer = useWatch({ control, name: 'ust_idnr' })
  const hatNummer = kundenart === 'unternehmen' && nummer.trim() !== ''

  const absenden = handleSubmit(() => {
    setDienstfehler(null)
    setKundeFehlt(false)
    starten(async () => {
      try {
        // Die Rohwerte senden: der Server prüft und vereinheitlicht selbst noch einmal.
        const werte = getValues()
        const ergebnis = kundeId ? await kundeAendern(kundeId, werte) : await kundeAnlegen(werte)
        if (ergebnis.ok && ergebnis.pruefung?.art === 'kunde_fehlt') {
          // Der Kunde wurde während der Prüfung gelöscht: nicht auf seine Seite wechseln, kein „gespeichert“, kein
          // „Erneut versuchen“ (beim Anlegen entstünde sonst ein zweiter Kunde) (BUG-16, EC-3).
          setKundeFehlt(true)
        } else if (ergebnis.ok) {
          toast.success('Kunde gespeichert.')
          if (ergebnis.pruefung?.art === 'gedrosselt') toast.warning(GEDROSSELT)
          if (ergebnis.pruefung?.art === 'nicht_abgeschlossen') toast.warning(NICHT_ABGESCHLOSSEN)
          router.push(`/kunden/${ergebnis.kundeId}`)
        } else if (ergebnis.code === 'kunde_nicht_gefunden') {
          // Der Kunde wurde in der Zwischenzeit gelöscht: endgültig, also ohne „Erneut versuchen“ (BUG-18, EC-3).
          setKundeFehlt(true)
        } else if (ergebnis.code === 'eingabe_ungueltig') {
          for (const [feld, meldung] of Object.entries(ergebnis.feldfehler ?? {})) {
            setError(feld as keyof KundeEingabe, { message: meldung })
          }
        } else {
          setDienstfehler(ergebnis.meldung)
        }
      } catch (ursache) {
        // Bei abgelaufener Sitzung führt die Weiterleitung zur Anmeldung (EC-6).
        unstable_rethrow(ursache)
        setDienstfehler(DIENSTFEHLER)
      }
    })
  })

  const feld = (name: keyof KundeEingabe) => ({
    id: name,
    'aria-invalid': !!errors[name],
    'aria-describedby': errors[name] ? `${name}-fehler` : undefined,
    ...register(name),
  })
  const fehlerZu = (name: keyof KundeEingabe) => (
    <FeldFehler id={`${name}-fehler`} meldung={errors[name]?.message} />
  )
  const eingabe = (
    name: keyof KundeEingabe,
    label: string,
    optionen: { autoComplete?: string; className?: string; hinweis?: string; type?: string } = {},
  ) => (
    <Field data-invalid={!!errors[name]}>
      <FieldLabel htmlFor={name}>{label}</FieldLabel>
      <Input
        {...feld(name)}
        type={optionen.type}
        autoComplete={optionen.autoComplete}
        className={`h-9 ${optionen.className ?? ''}`}
      />
      {optionen.hinweis && <FieldDescription>{optionen.hinweis}</FieldDescription>}
      {fehlerZu(name)}
    </Field>
  )

  const waehleKundenart = (art: Kundenart) => {
    setValue('kundenart', art)
    // Privatpersonen haben keine USt-IdNr. (AC-7): Eine schon getippte Nummer fällt weg.
    if (art === 'privatperson') setValue('ust_idnr', '')
  }

  return (
    <form method="post" onSubmit={absenden} noValidate className="flex max-w-2xl flex-col gap-8">
      <FieldSet>
        <FieldLegend>Kundenart</FieldLegend>
        {kundeId ? (
          <p className="text-sm">
            {KUNDENART_TEXT[kundenart]}
            <span className="ml-2 text-muted-foreground">Die Kundenart lässt sich nicht mehr ändern.</span>
          </p>
        ) : (
          <RadioGroup
            value={kundenart}
            onValueChange={(wert) => waehleKundenart(wert as Kundenart)}
            aria-label="Kundenart"
            className="flex w-auto flex-wrap gap-6"
          >
            {(['unternehmen', 'privatperson'] as const).map((art) => (
              <label key={art} className="flex items-center gap-2 text-sm">
                <RadioGroupItem value={art} />
                {KUNDENART_TEXT[art]}
              </label>
            ))}
          </RadioGroup>
        )}
      </FieldSet>

      <FieldSet>
        <FieldLegend>Name und Anschrift</FieldLegend>
        <FieldGroup>
          {eingabe('name', kundenart === 'unternehmen' ? 'Firmenname' : 'Vor- und Nachname', {
            autoComplete: kundenart === 'unternehmen' ? 'organization' : 'name',
          })}
          {eingabe('strasse', 'Straße und Hausnummer', { autoComplete: 'street-address' })}
          <div className="grid gap-5 sm:grid-cols-[8rem_1fr]">
            {eingabe('plz', 'PLZ', { autoComplete: 'postal-code' })}
            {eingabe('ort', 'Ort', { autoComplete: 'address-level2' })}
          </div>
          <Field data-invalid={!!errors.land}>
            <FieldLabel htmlFor="land">Land</FieldLabel>
            <Controller
              control={control}
              name="land"
              render={({ field }) => (
                <Select items={LANDAUSWAHL} value={field.value} onValueChange={(wert) => field.onChange(wert ?? '')}>
                  <SelectTrigger
                    id="land"
                    ref={field.ref}
                    onBlur={field.onBlur}
                    aria-invalid={!!errors.land}
                    aria-describedby={errors.land ? 'land-fehler' : undefined}
                    className="w-full data-[size=default]:h-9"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent alignItemWithTrigger={false}>
                    {LANDAUSWAHL.map(({ value, label }) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {fehlerZu('land')}
          </Field>
        </FieldGroup>
      </FieldSet>

      <FieldSet>
        <FieldLegend>Weitere Angaben</FieldLegend>
        <div className="grid gap-5 sm:grid-cols-2">
          {kundenart === 'unternehmen' &&
            eingabe('ust_idnr', 'USt-IdNr. (freiwillig)', {
              className: 'font-mono',
              hinweis: 'Wird nach dem Speichern über VIES geprüft.',
            })}
          {eingabe('email', 'E-Mail-Adresse (freiwillig)', { autoComplete: 'email', type: 'email' })}
        </div>
      </FieldSet>

      {kundeFehlt && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{KUNDE_FEHLT}</AlertDescription>
        </Alert>
      )}

      {dienstfehler && (
        <Alert variant="destructive">
          <AlertDescription>
            <p>{dienstfehler}</p>
            <Button type="submit" variant="outline" size="lg" disabled={laeuft}>
              Erneut versuchen
            </Button>
          </AlertDescription>
        </Alert>
      )}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" size="lg" disabled={laeuft}>
          {laeuft ? (hatNummer ? 'Speichere und prüfe …' : 'Speichere …') : 'Speichern'}
        </Button>
        {/* Zurück zum Kunden bzw. zur Liste, ohne etwas zu speichern. */}
        <Link href={kundeId ? `/kunden/${kundeId}` : '/kunden'} className={buttonVariants({ variant: 'outline', size: 'lg' })}>
          Abbrechen
        </Link>
      </div>
    </form>
  )
}
