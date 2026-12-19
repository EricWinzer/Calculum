import { z } from 'zod'
import { istBekanntesLand } from '@/lib/formate/laender.rules'
import { istGueltigePlz, plzMeldung } from '@/lib/formate/plz.rules'
import { zeichenAnzahl } from '@/lib/formate/text.rules'
import { istGueltigeUstIdnr, normalisiereUstIdnr } from '@/lib/formate/ust-idnr.rules'

const text = z.string().transform((wert) => wert.trim())

// Erst vereinheitlichen (schlägt nie fehl), dann alle Felder gemeinsam prüfen:
// so werden alle fehlerhaften Felder auf einmal markiert (AC-8).
const felder = z.object({
  kundenart: z.enum(['unternehmen', 'privatperson']),
  name: text,
  strasse: text,
  plz: text,
  ort: text,
  land: text,
  ust_idnr: z.string().transform(normalisiereUstIdnr),
  email: text,
})

type Werte = z.output<typeof felder>

function pruefen(w: Werte): Partial<Record<keyof Werte, string>> {
  const fehler: Partial<Record<keyof Werte, string>> = {}
  const pflicht = (feld: keyof Werte, bezeichnung: string) => {
    if (!w[feld]) fehler[feld] = `${bezeichnung} fehlt.`
  }
  const hoechstens = (feld: keyof Werte, laenge: number) => {
    if (zeichenAnzahl(w[feld]) > laenge) fehler[feld] ??= `Höchstens ${laenge} Zeichen.`
  }

  pflicht('name', w.kundenart === 'unternehmen' ? 'Firmenname' : 'Name')
  pflicht('strasse', 'Straße und Hausnummer')
  pflicht('plz', 'PLZ')
  pflicht('ort', 'Ort')
  pflicht('land', 'Land')

  hoechstens('name', 100)
  hoechstens('strasse', 100)
  hoechstens('ort', 60)
  hoechstens('email', 254)

  if (w.land && !istBekanntesLand(w.land)) fehler.land ??= 'Bitte ein Land aus der Liste wählen.'
  if (w.plz && !istGueltigePlz(w.plz, w.land)) fehler.plz ??= plzMeldung(w.land)
  if (w.email && !z.email().safeParse(w.email).success) {
    fehler.email ??= 'Bitte eine gültige E-Mail-Adresse eingeben.'
  }
  // Nur Unternehmen haben eine USt-IdNr. (AC-7); nur EU-Nummern mit gültigem Aufbau (PROJ-1).
  if (w.ust_idnr) {
    if (w.kundenart === 'privatperson') {
      fehler.ust_idnr = 'Privatpersonen haben keine USt-IdNr.'
    } else if (!istGueltigeUstIdnr(w.ust_idnr)) {
      fehler.ust_idnr = 'Die USt-IdNr. ist falsch aufgebaut (z. B. DE123456789).'
    }
  }
  return fehler
}

export const kundeSchema = felder
  .superRefine((werte, ctx) => {
    const fehler = pruefen(werte)
    // Reihenfolge wie im Formular, damit der Fokus auf das erste fehlerhafte Feld passt.
    for (const feld of Object.keys(felder.shape) as (keyof Werte)[]) {
      const meldung = fehler[feld]
      if (meldung) ctx.addIssue({ code: 'custom', path: [feld], message: meldung })
    }
  })
  // Leere freiwillige Felder heißen „keine Angabe“.
  .transform((w) => ({
    ...w,
    ust_idnr: w.ust_idnr || null,
    email: w.email || null,
  }))

export type KundeEingabe = z.input<typeof kundeSchema>
export type Kunde = z.output<typeof kundeSchema>
