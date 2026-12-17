'use client'

import { useState, useTransition } from 'react'
import { unstable_rethrow } from 'next/navigation'
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { FeldFehler } from '@/components/formular/feld-fehler'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { LAENDER } from '@/lib/formate/laender.rules'
import { firmendatenSpeichern } from './firmendaten.actions'
import { fuersFormular } from './firmendaten.rules'
import { firmendatenSchema, type Firmendaten, type FirmendatenEingabe } from './firmendaten.schema'

const LANDAUSWAHL = LAENDER.map(({ code, name }) => ({ value: code, label: name }))
const DIENSTFEHLER = 'Der Dienst ist gerade nicht erreichbar. Bitte gleich erneut versuchen.'

export function FirmendatenFormular({ anfang }: { anfang: FirmendatenEingabe }) {
  const [dienstfehler, setDienstfehler] = useState<string | null>(null)
  const [laeuft, starten] = useTransition()
  const {
    register,
    control,
    handleSubmit,
    getValues,
    reset,
    setError,
    formState: { errors },
  } = useForm<FirmendatenEingabe, unknown, Firmendaten>({
    resolver: zodResolver(firmendatenSchema),
    defaultValues: anfang,
  })

  const absenden = handleSubmit(() => {
    setDienstfehler(null)
    starten(async () => {
      try {
        // Die Rohwerte senden: der Server prüft und vereinheitlicht selbst noch einmal.
        const ergebnis = await firmendatenSpeichern(getValues())
        if (ergebnis.ok) {
          reset(fuersFormular(ergebnis.daten))
          toast.success('Firmendaten gespeichert.')
        } else if (ergebnis.code === 'eingabe_ungueltig') {
          for (const [feld, meldung] of Object.entries(ergebnis.feldfehler ?? {})) {
            setError(feld as keyof FirmendatenEingabe, { message: meldung })
          }
        } else {
          setDienstfehler(ergebnis.meldung)
        }
      } catch (ursache) {
        // Bei abgelaufener Sitzung führt die Weiterleitung zur Anmeldung.
        unstable_rethrow(ursache)
        setDienstfehler(DIENSTFEHLER)
      }
    })
  })

  // Gemeinsame Eigenschaften für Eingabefelder.
  const feld = (name: keyof FirmendatenEingabe) => ({
    id: name,
    'aria-invalid': !!errors[name],
    'aria-describedby': errors[name] ? `${name}-fehler` : undefined,
    ...register(name),
  })
  const fehlerZu = (name: keyof FirmendatenEingabe) => (
    <FeldFehler id={`${name}-fehler`} meldung={errors[name]?.message} />
  )
  const eingabe = (
    name: keyof FirmendatenEingabe,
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

  return (
    <form method="post" onSubmit={absenden} noValidate className="flex max-w-2xl flex-col gap-8">
      <FieldSet>
        <FieldLegend>Firma und Anschrift</FieldLegend>
        <FieldGroup>
          {eingabe('firmenname', 'Firmenname', { autoComplete: 'organization' })}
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
        <FieldLegend>Steuern</FieldLegend>
        <FieldDescription>Eine der beiden Angaben ist Pflicht.</FieldDescription>
        <div className="grid gap-5 sm:grid-cols-2">
          {eingabe('steuernummer', 'Steuernummer', { className: 'font-mono' })}
          {eingabe('ust_idnr', 'USt-IdNr.', { className: 'font-mono' })}
        </div>
      </FieldSet>

      <FieldSet>
        <FieldLegend>Bankverbindung</FieldLegend>
        <FieldGroup>
          {eingabe('iban', 'IBAN', { className: 'font-mono' })}
          <div className="grid gap-5 sm:grid-cols-2">
            {eingabe('bic', 'BIC (freiwillig)', { className: 'font-mono' })}
            {eingabe('bankname', 'Name der Bank (freiwillig)')}
          </div>
        </FieldGroup>
      </FieldSet>

      <FieldSet>
        <FieldLegend>Kontakt</FieldLegend>
        <div className="grid gap-5 sm:grid-cols-2">
          {eingabe('telefon', 'Telefon (freiwillig)', { autoComplete: 'tel', type: 'tel' })}
          {eingabe('kontakt_email', 'Kontakt-E-Mail (freiwillig)', { autoComplete: 'email', type: 'email' })}
        </div>
      </FieldSet>

      <FieldSet>
        <FieldLegend>Fußzeile</FieldLegend>
        <Field data-invalid={!!errors.fusszeile}>
          <FieldLabel htmlFor="fusszeile">Pflichtangaben für den Rechnungsfuß (freiwillig)</FieldLabel>
          <Textarea {...feld('fusszeile')} rows={3} />
          <FieldDescription>Zum Beispiel Handelsregister oder Geschäftsführung.</FieldDescription>
          {fehlerZu('fusszeile')}
        </Field>
      </FieldSet>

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
      <Button type="submit" size="lg" disabled={laeuft} className="self-start">
        Speichern
      </Button>
    </form>
  )
}
