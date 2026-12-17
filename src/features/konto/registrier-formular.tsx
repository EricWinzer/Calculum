'use client'

import { registrieren } from './konto.actions'
import { ZugangsFormularFelder } from './zugangs-formular'

export function RegistrierFormular() {
  return (
    <ZugangsFormularFelder
      aktion={registrieren}
      knopf="Konto anlegen"
      passwortArt="new-password"
      passwortHinweis="Mindestens 10 Zeichen."
    />
  )
}
