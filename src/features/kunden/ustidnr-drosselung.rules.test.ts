import { gedrosselt } from './ustidnr-drosselung.rules'

const alle = (anzahl: number, zeit: number) => Array.from({ length: anzahl }, () => zeit)

describe('Drosselung der USt-IdNr.-Prüfung (AC-21)', () => {
  it('lässt 9 Prüfungen in einer Minute zu und lehnt ab der zehnten Folgenden ab', () => {
    expect(gedrosselt(alle(9, 0), 1_000)).toBe(false)
    expect(gedrosselt(alle(10, 0), 1_000)).toBe(true)
  })
  it('zählt Prüfungen außerhalb der letzten 60 Sekunden nicht mit', () => {
    expect(gedrosselt(alle(10, 0), 60_000)).toBe(false)
    expect(gedrosselt(alle(10, 0), 59_999)).toBe(true)
  })
})
