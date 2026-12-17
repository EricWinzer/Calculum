import { z } from 'zod'

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email('Bitte eine gültige E-Mail-Adresse eingeben.').max(254, 'Die E-Mail-Adresse ist zu lang.'))

// Obergrenze 72: mehr wertet das Hash-Verfahren nicht aus.
const passwort = z
  .string()
  .min(10, 'Das Passwort braucht mindestens 10 Zeichen.')
  .max(72, 'Das Passwort darf höchstens 72 Zeichen haben.')

export const formularSchema = z.object({ email, passwort })

export const zugangsSchema = formularSchema.extend({ captchaToken: z.string().min(1) })

export type ZugangsFormular = z.input<typeof formularSchema>
export type Zugangsdaten = z.output<typeof zugangsSchema>
