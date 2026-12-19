'use client'

import { useState, useTransition, type ChangeEvent } from 'react'
import Link from 'next/link'
import { unstable_rethrow, useRouter } from 'next/navigation'
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, FormProvider, useForm, useWatch, type FieldPath } from 'react-hook-form'
import { toast } from 'sonner'
import { FeldFehler } from '@/components/formular/feld-fehler'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PositionenEditor } from './positionen-editor'
import { bruttoZuGross, euroAnzeige, MELDUNG, summenAusEingabe } from './rechnung.rules'
import { rechnungSchema, rechnungStart, type RechnungEingabe, type Rechnungsdaten } from './rechnung.schema'
import { RechnungErstellenDialog } from './rechnung-erstellen-dialog'
import { rechnungErstellen } from './rechnungen.actions'
import type { KundeFuerAuswahl } from './rechnungen.data'
import { SUMMEN_FEHLER_ID, SummenVorschau } from './summen-vorschau'

// Meldung über den Knöpfen. „Erneut versuchen“ gibt es nur, wo Wiederholen helfen kann (EC-3),
// den Link zu den Firmendaten nur, wenn dort etwas fehlt (EC-4).
type Meldung = { text: string; art: 'hinweis' | 'firmendaten' | 'wiederholen' }

type Kopffeld = 'kunde_id' | 'rechnungsdatum' | 'leistungsdatum' | 'zahlungsziel'

// Absendekennung als UUID v4 aus dem Zufallsgenerator des Browsers. Nicht randomUUID: Das gibt es nur über
// HTTPS, die App läuft später aber auch im lokalen Netz (Design, „Formular, Verhalten im Browser“).
function neueAbsendekennung(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 0x0f) | 0x40 // Version 4
  bytes[8] = (bytes[8] & 0x3f) | 0x80 // Variante nach RFC 9562
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

// Rechnung schreiben (AC-3 bis AC-7). Prüft zuerst im Browser, fragt dann im Dialog nach und sendet erst danach.
export function RechnungFormular({ kunden, heute }: { kunden: KundeFuerAuswahl[]; heute: string }) {
  const router = useRouter()
  // Einmal je geöffnetem Formular; jedes weitere Absenden und „Erneut versuchen“ senden dieselbe (EC-2, EC-3).
  const [absendekennung] = useState(neueAbsendekennung)
  const [dialogOffen, setDialogOffen] = useState(false)
  const [meldung, setMeldung] = useState<Meldung | null>(null)
  const [laeuft, starten] = useTransition()
  // Hat der Nutzer das Leistungsdatum selbst geändert, folgt es dem Rechnungsdatum nicht mehr.
  const [leistungsdatumEigen, setLeistungsdatumEigen] = useState(false)

  const formular = useForm<RechnungEingabe, unknown, Rechnungsdaten>({
    resolver: zodResolver(rechnungSchema),
    defaultValues: rechnungStart(heute),
  })
  const {
    register,
    control,
    handleSubmit,
    getValues,
    getFieldState,
    setValue,
    setError,
    formState: { errors },
  } = formular

  const positionen = useWatch({ control, name: 'positionen' })
  const kundeId = useWatch({ control, name: 'kunde_id' })
  const summen = summenAusEingabe(positionen)
  const zuGross = bruttoZuGross(summen)
  const kundenname = kunden.find(({ id }) => id === kundeId)?.name ?? ''
  const kundenauswahl = kunden.map(({ id, name, ort }) => ({ value: id, label: `${name}, ${ort}` }))

  // Gültig: Rückfrage im Dialog. Ungültig: kein Dialog, Felder markiert, Fokus auf das erste (AC-6).
  const pruefen = handleSubmit(() => {
    setMeldung(null)
    setDialogOffen(true)
  })

  const senden = () => {
    setMeldung(null)
    starten(async () => {
      try {
        // Die Rohwerte senden: Der Server prüft und rechnet selbst noch einmal (AC-7).
        const ergebnis = await rechnungErstellen(getValues(), absendekennung)
        if (ergebnis.ok) {
          // Der Dialog bleibt bis zum Seitenwechsel offen und gesperrt: kein zweites Absenden (EC-2).
          toast.success(`Rechnung ${ergebnis.rechnungsnummer} erstellt`)
          router.push(`/rechnungen/${ergebnis.id}`)
          return
        }
        setDialogOffen(false)
        switch (ergebnis.code) {
          case 'eingabe_ungueltig':
            for (const [pfad, text] of Object.entries(ergebnis.feldfehler)) {
              setError(pfad as FieldPath<RechnungEingabe>, { message: text })
            }
            setMeldung({ text: ergebnis.meldung, art: 'hinweis' })
            break
          case 'kunde_nicht_gefunden':
            // Der Kunde wurde inzwischen gelöscht: Auswahl leeren, Grund am Feld, kein Wiederholen (EC-4).
            setValue('kunde_id', '')
            setError('kunde_id', { message: ergebnis.meldung })
            setMeldung({ text: MELDUNG.eingabe_ungueltig, art: 'hinweis' })
            break
          case 'firmendaten_unvollstaendig':
            setMeldung({ text: ergebnis.meldung, art: 'firmendaten' })
            break
          case 'dienst_nicht_erreichbar':
            setMeldung({ text: ergebnis.meldung, art: 'wiederholen' })
            break
          default:
            setMeldung({ text: ergebnis.meldung, art: 'hinweis' })
        }
      } catch (ursache) {
        // Bei abgelaufener Sitzung führt die Weiterleitung zur Anmeldung.
        unstable_rethrow(ursache)
        setDialogOffen(false)
        setMeldung({ text: MELDUNG.dienst_nicht_erreichbar, art: 'wiederholen' })
      }
    })
  }

  const feld = (name: Kopffeld) => ({
    id: name,
    'aria-invalid': !!errors[name],
    'aria-describedby': errors[name] ? `${name}-fehler` : undefined,
  })
  const fehlerZu = (name: Kopffeld) => <FeldFehler id={`${name}-fehler`} meldung={errors[name]?.message} />

  return (
    <FormProvider {...formular}>
      <form method="post" onSubmit={pruefen} noValidate className="flex flex-col gap-8">
        <Card>
          <CardHeader>
            <CardTitle>
              <h2>Rechnung</h2>
            </CardTitle>
          </CardHeader>
          {/* Schmal untereinander, sonst Kunde über die ganze Breite und die drei Angaben nebeneinander. */}
          <CardContent className="@container">
            <div className="grid gap-5 @md:grid-cols-2 @2xl:grid-cols-3">
              <Field data-invalid={!!errors.kunde_id} className="min-w-0 @md:col-span-full">
                <FieldLabel htmlFor="kunde_id">Kunde</FieldLabel>
                <Controller
                  control={control}
                  name="kunde_id"
                  render={({ field }) => (
                    <Select
                      items={kundenauswahl}
                      value={field.value || null}
                      onValueChange={(wert) => field.onChange(wert ?? '')}
                    >
                      <SelectTrigger
                        {...feld('kunde_id')}
                        ref={field.ref}
                        onBlur={field.onBlur}
                        className="w-full data-[size=default]:h-9"
                      >
                        <SelectValue placeholder="Kunden wählen" />
                      </SelectTrigger>
                      <SelectContent alignItemWithTrigger={false}>
                        {kundenauswahl.map(({ value, label }) => (
                          <SelectItem key={value} value={value}>
                            {label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                {fehlerZu('kunde_id')}
              </Field>
              <Field data-invalid={!!errors.rechnungsdatum} className="min-w-0">
                <FieldLabel htmlFor="rechnungsdatum">Rechnungsdatum</FieldLabel>
                <Input
                  type="date"
                  className="h-9"
                  {...feld('rechnungsdatum')}
                  {...register('rechnungsdatum', {
                    onChange: (ereignis: ChangeEvent<HTMLInputElement>) => {
                      if (leistungsdatumEigen) return
                      setValue('leistungsdatum', ereignis.target.value, {
                        shouldValidate: getFieldState('leistungsdatum').invalid,
                      })
                    },
                  })}
                />
                {fehlerZu('rechnungsdatum')}
              </Field>
              <Field data-invalid={!!errors.leistungsdatum} className="min-w-0">
                <FieldLabel htmlFor="leistungsdatum">Leistungsdatum</FieldLabel>
                <Input
                  type="date"
                  className="h-9"
                  {...feld('leistungsdatum')}
                  {...register('leistungsdatum', {
                    onChange: () => setLeistungsdatumEigen(true),
                  })}
                />
                {fehlerZu('leistungsdatum')}
              </Field>
              <Field data-invalid={!!errors.zahlungsziel} className="min-w-0">
                <FieldLabel htmlFor="zahlungsziel">Zahlungsziel in Tagen</FieldLabel>
                <Input
                  inputMode="numeric"
                  autoComplete="off"
                  className="h-9 text-right tabular-nums"
                  {...feld('zahlungsziel')}
                  {...register('zahlungsziel')}
                />
                {fehlerZu('zahlungsziel')}
              </Field>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>
              <h2>Positionen</h2>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <PositionenEditor />
          </CardContent>
        </Card>

        <SummenVorschau positionen={positionen} />

        {meldung && (
          <Alert variant="destructive" role="alert">
            <AlertDescription className="flex flex-col items-start gap-3">
              <p>{meldung.text}</p>
              {meldung.art === 'firmendaten' && (
                <Link href="/firmendaten" className={buttonVariants({ variant: 'outline', size: 'lg' })}>
                  Zu den Firmendaten
                </Link>
              )}
              {/* „Erneut versuchen“ geht durch dieselbe Prüfung und denselben Dialog wie das Absenden; die Kennung bleibt (EC-3). */}
              {meldung.art === 'wiederholen' && (
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  disabled={laeuft || zuGross}
                  aria-describedby={zuGross ? SUMMEN_FEHLER_ID : undefined}
                  onClick={pruefen}
                >
                  Erneut versuchen
                </Button>
              )}
            </AlertDescription>
          </Alert>
        )}

        <div className="flex flex-wrap gap-3">
          {/* Über der Grenze der Bruttosumme bleibt der Knopf gesperrt; der Grund steht in der Karte „Summen“ (EC-7). */}
          <Button
            type="submit"
            size="lg"
            disabled={laeuft || zuGross}
            aria-describedby={zuGross ? SUMMEN_FEHLER_ID : undefined}
          >
            Rechnung erstellen
          </Button>
          <Link href="/rechnungen" className={buttonVariants({ variant: 'outline', size: 'lg' })}>
            Abbrechen
          </Link>
        </div>
      </form>

      <RechnungErstellenDialog
        offen={dialogOffen}
        beiOffenAenderung={setDialogOffen}
        kunde={kundenname}
        brutto={euroAnzeige(summen.brutto)}
        laeuft={laeuft}
        beiBestaetigung={senden}
      />
    </FormProvider>
  )
}
