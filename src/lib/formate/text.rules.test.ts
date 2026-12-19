import { describe, expect, it } from 'vitest'
import { zeichenAnzahl } from './text.rules'

describe('zeichenAnzahl', () => {
  it('zählt einfache Texte und Umlaute je Zeichen', () => {
    expect(zeichenAnzahl('')).toBe(0)
    expect(zeichenAnzahl('Größe')).toBe(5)
  })

  it('zählt ein Emoji als ein Zeichen, nicht als zwei UTF-16-Einheiten', () => {
    expect(zeichenAnzahl('😀')).toBe(1)
    expect(zeichenAnzahl('a😀b')).toBe(3)
    expect(zeichenAnzahl('😀'.repeat(101))).toBe(101)
  })
})
