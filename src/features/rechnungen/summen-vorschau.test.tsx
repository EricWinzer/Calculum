import { render, screen } from '@testing-library/react'
import { SummenVorschau } from './summen-vorschau'

const NBSP = ' '
const euro = (text: string) => `${text}${NBSP}€`
const zeile = (menge: string, einzelpreis: string, steuersatz: string) => ({ menge, einzelpreis, steuersatz })

// Paare aus Begriff und Wert der Summenliste, in der angezeigten Reihenfolge.
function summenliste() {
  const begriffe = Array.from(document.querySelectorAll('dt')).map((dt) => dt.textContent)
  const werte = Array.from(document.querySelectorAll('dd')).map((dd) => dd.textContent)
  return begriffe.map((begriff, i) => [begriff, werte[i]])
}

describe('Karte „Summen“', () => {
  it('zeigt Nettosumme, Umsatzsteuer je Satz aus der Summe und Bruttosumme (AC-5)', () => {
    render(<SummenVorschau positionen={[zeile('1,5', '19,90', '19'), zeile('2', '10', '7'), zeile('1', '4,99', '0')]} />)
    expect(screen.getByRole('heading', { name: 'Summen' })).toBeInTheDocument()
    expect(summenliste()).toEqual([
      ['Nettosumme', euro('54,84')],
      [`Umsatzsteuer 19 % auf ${euro('29,85')}`, euro('5,67')],
      [`Umsatzsteuer 7 % auf ${euro('20,00')}`, euro('1,40')],
      [`Umsatzsteuer 0 % auf ${euro('4,99')}`, euro('0,00')],
      ['Bruttosumme', euro('61,91')],
    ])
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('rundet die Zeile kaufmännisch und die Steuer aus der Summe (EC-6)', () => {
    // zehnmal 0,03 € bei 19 %: Steuer 0,06 €, nicht 10 × 0,01 €
    render(<SummenVorschau positionen={Array.from({ length: 10 }, () => zeile('1', '0,03', '19'))} />)
    expect(summenliste()).toEqual([
      ['Nettosumme', euro('0,30')],
      [`Umsatzsteuer 19 % auf ${euro('0,30')}`, euro('0,06')],
      ['Bruttosumme', euro('0,36')],
    ])
  })

  it('zählt unlesbare Werte als 0', () => {
    render(<SummenVorschau positionen={[zeile('1.5', '10', '19'), zeile('', '', '19')]} />)
    expect(screen.getByTestId('bruttosumme').textContent).toBe(euro('0,00'))
  })

  it('meldet eine zu große Bruttosumme im Summenblock (EC-7)', () => {
    render(<SummenVorschau positionen={[zeile('99999,999', '999999,99', '19')]} />)
    expect(screen.getByRole('alert').textContent).toBe(`Die Bruttosumme darf ${euro('99.999.999,99')} nicht übersteigen.`)
    expect(screen.getByRole('alert')).toHaveAttribute('id', 'summen-fehler')
  })

  it('lässt genau 99.999.999,99 € Brutto ohne Meldung zu', () => {
    render(<SummenVorschau positionen={[zeile('100', '999999,99', '0'), zeile('1', '0,99', '0')]} />)
    expect(screen.getByTestId('bruttosumme').textContent).toBe(euro('99.999.999,99'))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
