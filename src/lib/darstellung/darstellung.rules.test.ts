import { aufloesen, wahlLesen } from './darstellung.rules'

describe('wahlLesen', () => {
  it('übernimmt die drei gültigen Werte', () => {
    expect(wahlLesen('hell')).toBe('hell')
    expect(wahlLesen('dunkel')).toBe('dunkel')
    expect(wahlLesen('system')).toBe('system')
  })

  it('behandelt fehlende und unbekannte Werte als „system“ (AC-12)', () => {
    expect(wahlLesen(null)).toBe('system')
    expect(wahlLesen(undefined)).toBe('system')
    expect(wahlLesen('blau')).toBe('system')
  })
})

describe('aufloesen', () => {
  it('folgt bei „system“ dem Gerät (AC-12)', () => {
    expect(aufloesen('system', true)).toBe('dunkel')
    expect(aufloesen('system', false)).toBe('hell')
  })

  it('ignoriert das Gerät bei fester Wahl (AC-13)', () => {
    expect(aufloesen('hell', true)).toBe('hell')
    expect(aufloesen('dunkel', false)).toBe('dunkel')
  })
})
