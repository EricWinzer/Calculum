import { z } from 'zod'
import { istGueltigeIban, normalisiereIban } from '@/lib/formate/iban.rules'
import { istBekanntesLand } from '@/lib/formate/laender.rules'
import { istGueltigePlz, plzMeldung } from '@/lib/formate/plz.rules'
import { zeichenAnzahl } from '@/lib/formate/text.rules'
import { istGueltigeUstIdnr, normalisiereUstIdnr } from '@/lib/formate/ust-idnr.rules'

const text = z.string().transform((wert) => wert.trim())
const grossOhneLeerzeichen = z.string().transform((wert) => wert.replace(/\s+/g, '').toUpperCase())

// Erst vereinheitlichen (schlägt nie fehl), dann alle Felder gemeinsam prüfen:
// so werden alle fehlerhaften Felder auf einmal markiert (AC-12).
const felder = z.object({
  firmenname: text,
  strasse: text,
  plz: text,
  ort: text,
  land: text,
  steuernummer: text,
  ust_idnr: z.string().transform(normalisiereUstIdnr),
  iban: z.string().transform(normalisiereIban),
  bic: grossOhneLeerzeichen,
  bankname: text,
  telefon: text,
  kontakt_email: text,
  fusszeile: z.string().transform((wert) => wert.replace(/\r\n/g, '\n').trim()),
})

type Werte = z.output<typeof felder>

function pruefen(w: Werte): Partial<Record<keyof Werte, string>> {
  const fehler: Partial<Record<keyof Werte, string>> = {}
  const pflicht = (feld: keyof Werte, name: string) => {
    if (!w[feld]) fehler[feld] = `${name} fehlt.`
  }
  const hoechstens = (feld: keyof Werte, laenge: number) => {
    if (zeichenAnzahl(w[feld]) > laenge) fehler[feld] ??= `Höchstens ${laenge} Zeichen.`
  }
  // Format nur prüfen, wenn etwas eingetragen ist.
  const format = (feld: keyof Werte, gueltig: (wert: string) => boolean, meldung: string) => {
    if (w[feld] && !gueltig(w[feld])) fehler[feld] ??= meldung
  }

  pflicht('firmenname', 'Firmenname')
  pflicht('strasse', 'Straße und Hausnummer')
  pflicht('plz', 'PLZ')
  pflicht('ort', 'Ort')
  pflicht('land', 'Land')
  pflicht('iban', 'IBAN')

  hoechstens('firmenname', 100)
  hoechstens('strasse', 100)
  hoechstens('ort', 60)
  hoechstens('steuernummer', 20)
  hoechstens('bankname', 70)
  hoechstens('telefon', 30)
  hoechstens('kontakt_email', 254)
  hoechstens('fusszeile', 500)

  format('land', istBekanntesLand, 'Bitte ein Land aus der Liste wählen.')
  format('plz', (plz) => istGueltigePlz(plz, w.land), plzMeldung(w.land))
  format(
    'steuernummer',
    (nr) => /^[\d/ ]+$/.test(nr) && /^\d{10,13}$/.test(nr.replace(/[/ ]/g, '')),
    'Die Steuernummer hat 10 bis 13 Ziffern, dazu sind „/“ und Leerzeichen erlaubt.',
  )
  format('ust_idnr', istGueltigeUstIdnr, 'Die USt-IdNr. ist falsch aufgebaut (z. B. DE123456789).')
  format('iban', istGueltigeIban, 'Die IBAN ist falsch. Bitte Ziffern prüfen.')
  format('bic', (bic) => /^[A-Z0-9]{8}([A-Z0-9]{3})?$/.test(bic), 'Die BIC hat 8 oder 11 Zeichen.')
  format(
    'telefon',
    (nr) => /^[\d +\-/()]+$/.test(nr),
    'Erlaubt sind Ziffern, Leerzeichen und + - / ( ).',
  )
  format(
    'kontakt_email',
    (adresse) => z.email().safeParse(adresse).success,
    'Bitte eine gültige E-Mail-Adresse eingeben.',
  )

  if (!w.steuernummer && !w.ust_idnr) {
    fehler.steuernummer = fehler.ust_idnr = 'Steuernummer oder USt-IdNr. angeben.'
  }
  return fehler
}

export const firmendatenSchema = felder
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
    steuernummer: w.steuernummer || null,
    ust_idnr: w.ust_idnr || null,
    bic: w.bic || null,
    bankname: w.bankname || null,
    telefon: w.telefon || null,
    kontakt_email: w.kontakt_email || null,
    fusszeile: w.fusszeile || null,
  }))

export type FirmendatenEingabe = z.input<typeof firmendatenSchema>
export type Firmendaten = z.output<typeof firmendatenSchema>
