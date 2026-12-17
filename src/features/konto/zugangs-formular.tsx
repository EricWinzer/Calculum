'use client'

// Gemeinsames Formular für Anmelden und Registrieren.
import { useRef, useState, useTransition } from 'react'
import Link from 'next/link'
import { unstable_rethrow } from 'next/navigation'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { FeldFehler } from '@/components/formular/feld-fehler'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { fehler, type KontoFehler } from './konto.rules'
import { formularSchema, type ZugangsFormular } from './konto.schema'
import { TurnstileFeld, type TurnstileSteuerung } from './turnstile-feld'

export function ZugangsFormularFelder({
  aktion,
  knopf,
  passwortArt,
  passwortHinweis,
}: {
  aktion: (eingabe: unknown) => Promise<KontoFehler>
  knopf: string
  passwortArt: 'current-password' | 'new-password'
  passwortHinweis?: string
}) {
  const [token, setToken] = useState('')
  const [meldung, setMeldung] = useState<KontoFehler | null>(null)
  const [laeuft, starten] = useTransition()
  const captcha = useRef<TurnstileSteuerung>(null)
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ZugangsFormular>({
    resolver: zodResolver(formularSchema),
    defaultValues: { email: '', passwort: '' },
  })

  // Der Handler entsteht erst beim Absenden, weil er auf das CAPTCHA-Feld (Ref) zugreift.
  function absenden(ereignis: React.FormEvent<HTMLFormElement>) {
    void handleSubmit((werte) => {
      setMeldung(null)
      starten(async () => {
        try {
          const ergebnis = await aktion({ ...werte, captchaToken: token })
          for (const feld of ['email', 'passwort'] as const) {
            const text = ergebnis.feldfehler?.[feld]
            if (text) setError(feld, { message: text })
          }
          setMeldung(ergebnis)
        } catch (ursache) {
          // Die Weiterleitung nach Erfolg kommt als Ausnahme an und muss durch.
          unstable_rethrow(ursache)
          setMeldung(fehler('dienst_nicht_erreichbar'))
        }
        captcha.current?.erneuern()
      })
    })(ereignis)
  }

  const gesperrt = laeuft || !token

  return (
    // method="post": ohne JavaScript landet das Passwort nie in der Adresszeile.
    <form method="post" onSubmit={absenden} noValidate>
      <FieldGroup>
        {meldung && (
          <Alert variant="destructive">
            <AlertDescription>
              <p>{meldung.meldung}</p>
              {meldung.code === 'registrierung_nicht_moeglich' && (
                <p>
                  <Link href="/anmelden">Zur Anmeldung</Link>
                </p>
              )}
              {meldung.code === 'dienst_nicht_erreichbar' && (
                <Button type="submit" variant="outline" size="lg" disabled={gesperrt}>
                  Erneut versuchen
                </Button>
              )}
            </AlertDescription>
          </Alert>
        )}
        <Field data-invalid={!!errors.email}>
          <FieldLabel htmlFor="email">E-Mail-Adresse</FieldLabel>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            className="h-9"
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? 'email-fehler' : undefined}
            {...register('email')}
          />
          <FeldFehler id="email-fehler" meldung={errors.email?.message} />
        </Field>
        <Field data-invalid={!!errors.passwort}>
          <FieldLabel htmlFor="passwort">Passwort</FieldLabel>
          <Input
            id="passwort"
            type="password"
            autoComplete={passwortArt}
            className="h-9"
            aria-invalid={!!errors.passwort}
            aria-describedby={errors.passwort ? 'passwort-fehler' : undefined}
            {...register('passwort')}
          />
          {passwortHinweis && <FieldDescription>{passwortHinweis}</FieldDescription>}
          <FeldFehler id="passwort-fehler" meldung={errors.passwort?.message} />
        </Field>
        <TurnstileFeld ref={captcha} onToken={setToken} />
        <Button type="submit" size="lg" disabled={gesperrt}>
          {knopf}
        </Button>
      </FieldGroup>
    </form>
  )
}
