export type KontoFehlercode =
  | 'eingabe_ungueltig'
  | 'anmeldung_fehlgeschlagen'
  | 'gesperrt'
  | 'registrierung_nicht_moeglich'
  | 'captcha_ungueltig'
  | 'zu_viele_anfragen'
  | 'dienst_nicht_erreichbar'

export type KontoFehler = {
  code: KontoFehlercode
  meldung: string
  feldfehler?: { email?: string; passwort?: string }
}

const MELDUNGEN: Record<Exclude<KontoFehlercode, 'gesperrt'>, string> = {
  eingabe_ungueltig: 'Bitte die markierten Felder prüfen.',
  anmeldung_fehlgeschlagen: 'E-Mail-Adresse oder Passwort ist falsch.',
  registrierung_nicht_moeglich: 'Registrierung nicht möglich.',
  captcha_ungueltig:
    'Die Sicherheitsprüfung ist abgelaufen oder fehlgeschlagen. Bitte erneut bestätigen.',
  zu_viele_anfragen: 'Zu viele Anfragen. Bitte in einigen Minuten erneut versuchen.',
  dienst_nicht_erreichbar: 'Der Dienst ist gerade nicht erreichbar. Bitte gleich erneut versuchen.',
}

export function fehler(code: Exclude<KontoFehlercode, 'gesperrt'>): KontoFehler {
  return { code, meldung: MELDUNGEN[code] }
}

export function wartezeitInMinuten(gesperrtBis: number, jetzt: number): number {
  return Math.max(1, Math.ceil((gesperrtBis - jetzt) / 60_000))
}

export function gesperrtFehler(gesperrtBis: number, jetzt: number): KontoFehler {
  const minuten = wartezeitInMinuten(gesperrtBis, jetzt)
  const einheit = minuten === 1 ? 'Minute' : 'Minuten'
  return {
    code: 'gesperrt',
    meldung: `Zu viele Fehlversuche. Erneuter Versuch in ${minuten} ${einheit} möglich.`,
  }
}
