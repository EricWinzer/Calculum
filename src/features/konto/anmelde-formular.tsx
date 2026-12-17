'use client'

import { anmelden } from './konto.actions'
import { ZugangsFormularFelder } from './zugangs-formular'

export function AnmeldeFormular() {
  return <ZugangsFormularFelder aktion={anmelden} knopf="Anmelden" passwortArt="current-password" />
}
