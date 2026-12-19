import { formatiereIban } from '@/lib/formate/iban.rules'
import { LAENDER } from '@/lib/formate/laender.rules'
import {
  centAusDb,
  datumAnzeige,
  euroAnzeige,
  mengeAnzeige,
  steuersatzAnzeige,
  tausendstelAusDb,
  type Rechnung,
} from './rechnung.rules'

// Das Rechnungsdokument für „Rechnung ansehen“ und die Druckansicht, damit beide gleich aussehen.
// Rein darstellend: Alle Angaben stammen aus der Kopie auf der Rechnung, nie aus dem aktuellen Kunden
// oder den aktuellen Firmendaten (AC-8). Feste Farben statt der Farbwerte des Design-Systems, weil
// Papier auch im Dunkelmodus weiß bleibt. Lange Wörter ohne Leerzeichen brechen mit
// [overflow-wrap:anywhere] um und sprengen weder Tabelle noch Seite (EC-8).

// Das Land steht nur bei Anschriften außerhalb Deutschlands.
function landName(code: string): string | null {
  if (code === 'DE') return null
  return LAENDER.find((land) => land.code === code)?.name ?? code
}

function euro(text: string): string {
  return euroAnzeige(centAusDb(text))
}

export function RechnungDokument({ rechnung }: { rechnung: Rechnung }) {
  const ausstellerLand = landName(rechnung.aussteller_land)
  const empfaengerLand = landName(rechnung.empfaenger_land)

  return (
    <article
      aria-label={`Rechnung ${rechnung.rechnungsnummer}`}
      className="mx-auto flex w-full max-w-[210mm] flex-col gap-8 rounded-md border border-neutral-300 bg-white p-6 text-sm text-neutral-900 sm:p-12 print:max-w-none print:rounded-none print:border-0 print:p-0"
    >
      <div
        role="group"
        aria-label="Rechnungssteller"
        className="flex flex-col gap-0.5 border-b border-neutral-300 pb-6 text-neutral-600 [overflow-wrap:anywhere]"
      >
        <p className="text-base font-semibold text-neutral-900">{rechnung.aussteller_firmenname}</p>
        <p>{rechnung.aussteller_strasse}</p>
        <p>
          {rechnung.aussteller_plz} {rechnung.aussteller_ort}
        </p>
        {ausstellerLand ? <p>{ausstellerLand}</p> : null}
        {rechnung.aussteller_steuernummer ? (
          <p>
            Steuernummer: <span className="font-mono">{rechnung.aussteller_steuernummer}</span>
          </p>
        ) : null}
        {rechnung.aussteller_ust_idnr ? (
          <p>
            USt-IdNr.: <span className="font-mono">{rechnung.aussteller_ust_idnr}</span>
          </p>
        ) : null}
        {rechnung.aussteller_telefon ? <p>Telefon: {rechnung.aussteller_telefon}</p> : null}
        {rechnung.aussteller_kontakt_email ? <p>E-Mail: {rechnung.aussteller_kontakt_email}</p> : null}
      </div>

      {/* EC-9: ohne USt-IdNr. des Kunden gibt es keine (leere) Zeile dafür. */}
      <div role="group" aria-label="Empfänger" className="flex flex-col gap-0.5 [overflow-wrap:anywhere]">
        <p className="font-medium">{rechnung.empfaenger_name}</p>
        <p>{rechnung.empfaenger_strasse}</p>
        <p>
          {rechnung.empfaenger_plz} {rechnung.empfaenger_ort}
        </p>
        {empfaengerLand ? <p>{empfaengerLand}</p> : null}
        {rechnung.empfaenger_ust_idnr ? (
          <p>
            USt-IdNr.: <span className="font-mono">{rechnung.empfaenger_ust_idnr}</span>
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-4">
        <h2 className="text-xl font-semibold">Rechnung</h2>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4 print:grid-cols-4">
          <div className="flex flex-col gap-0.5">
            <dt className="text-xs text-neutral-600">Rechnungsnummer</dt>
            <dd className="font-mono">{rechnung.rechnungsnummer}</dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="text-xs text-neutral-600">Rechnungsdatum</dt>
            <dd className="tabular-nums">{datumAnzeige(rechnung.rechnungsdatum)}</dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="text-xs text-neutral-600">Leistungsdatum</dt>
            <dd className="tabular-nums">{datumAnzeige(rechnung.leistungsdatum)}</dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="text-xs text-neutral-600">Fällig am</dt>
            <dd className="tabular-nums">{datumAnzeige(rechnung.faellig_am)}</dd>
          </div>
        </dl>
      </div>

      {/* Schmale Bildschirme rollen die Tabelle waagerecht, auch per Tastatur; beim Druck gilt das
          nicht, damit der Browser die Tabelle auf Seiten verteilen kann. Das echte thead wiederholt
          sich dabei auf jeder Seite, eine Zeile wird nicht zerschnitten. */}
      <div
        role="region"
        aria-label="Positionen"
        tabIndex={0}
        className="overflow-x-auto rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 print:overflow-visible"
      >
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-neutral-300 text-left">
              <th scope="col" className="py-2 pr-4 text-right font-medium whitespace-nowrap">
                Pos.
              </th>
              <th scope="col" className="min-w-48 py-2 pr-4 font-medium print:min-w-0">
                Beschreibung
              </th>
              <th scope="col" className="py-2 pr-4 text-right font-medium whitespace-nowrap">
                Menge
              </th>
              <th scope="col" className="py-2 pr-4 font-medium whitespace-nowrap">
                Einheit
              </th>
              <th scope="col" className="py-2 pr-4 text-right font-medium whitespace-nowrap">
                Einzelpreis
              </th>
              <th scope="col" className="py-2 pr-4 text-right font-medium whitespace-nowrap">
                USt.
              </th>
              <th scope="col" className="py-2 text-right font-medium whitespace-nowrap">
                Summe netto
              </th>
            </tr>
          </thead>
          <tbody>
            {rechnung.positionen.map((position) => (
              <tr
                key={position.positionsnummer}
                className="break-inside-avoid border-b border-neutral-200 align-top"
              >
                <td className="py-2 pr-4 text-right tabular-nums">{position.positionsnummer}</td>
                <td className="py-2 pr-4 [overflow-wrap:anywhere]">{position.beschreibung}</td>
                <td className="py-2 pr-4 text-right whitespace-nowrap tabular-nums">
                  {mengeAnzeige(tausendstelAusDb(position.menge))}
                </td>
                <td className="py-2 pr-4 break-words">{position.einheit}</td>
                <td className="py-2 pr-4 text-right whitespace-nowrap tabular-nums">
                  {euro(position.einzelpreis)}
                </td>
                <td className="py-2 pr-4 text-right whitespace-nowrap tabular-nums">
                  {steuersatzAnzeige(position.steuersatz)}
                </td>
                <td className="py-2 text-right whitespace-nowrap tabular-nums">{euro(position.summe_netto)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <dl className="ml-auto flex w-full break-inside-avoid flex-col gap-1 tabular-nums sm:w-96 print:w-96">
        <div className="flex justify-between gap-6">
          <dt>Nettosumme</dt>
          <dd className="text-right whitespace-nowrap">{euro(rechnung.nettosumme)}</dd>
        </div>
        {rechnung.steuern.map((steuer) => (
          <div key={steuer.steuersatz} className="flex justify-between gap-6">
            <dt>{`Umsatzsteuer ${steuersatzAnzeige(steuer.steuersatz)} auf ${euro(steuer.nettobetrag)}`}</dt>
            <dd className="text-right whitespace-nowrap">{euro(steuer.steuerbetrag)}</dd>
          </div>
        ))}
        <div className="mt-1 flex justify-between gap-6 border-t border-neutral-300 pt-2 text-base font-semibold">
          <dt>Bruttosumme</dt>
          <dd className="text-right whitespace-nowrap">{euro(rechnung.bruttosumme)}</dd>
        </div>
      </dl>

      <div className="flex break-inside-avoid flex-col gap-2">
        <h3 className="font-semibold">Bankverbindung</h3>
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1">
          <dt className="text-neutral-600">IBAN</dt>
          <dd className="font-mono">{formatiereIban(rechnung.aussteller_iban)}</dd>
          {rechnung.aussteller_bic ? (
            <>
              <dt className="text-neutral-600">BIC</dt>
              <dd>{rechnung.aussteller_bic}</dd>
            </>
          ) : null}
          {rechnung.aussteller_bankname ? (
            <>
              <dt className="text-neutral-600">Bank</dt>
              <dd className="[overflow-wrap:anywhere]">{rechnung.aussteller_bankname}</dd>
            </>
          ) : null}
        </dl>
      </div>

      {/* Am Ende des Dokuments, nicht fest am Seitenrand; Zeilenumbrüche des Freitexts bleiben. */}
      {rechnung.aussteller_fusszeile ? (
        <footer className="border-t border-neutral-300 pt-4 text-xs whitespace-pre-line text-neutral-600 [overflow-wrap:anywhere]">
          {rechnung.aussteller_fusszeile}
        </footer>
      ) : null}
    </article>
  )
}
