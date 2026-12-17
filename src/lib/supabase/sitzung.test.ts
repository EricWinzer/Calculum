import { describe, expect, it } from 'vitest'
import { istDienstfehler } from './sitzung'

describe('istDienstfehler (EC-3)', () => {
  it('erkennt Ausfälle des Dienstes', () => {
    expect(istDienstfehler({ name: 'AuthRetryableFetchError' })).toBe(true)
    expect(istDienstfehler({ name: 'AuthUnknownError' })).toBe(true)
    expect(istDienstfehler({ status: 0 })).toBe(true)
    expect(istDienstfehler({ status: 503 })).toBe(true)
  })

  it('hält abgelehnte Anfragen nicht für Ausfälle', () => {
    expect(istDienstfehler({ name: 'AuthApiError', status: 400 })).toBe(false)
    expect(istDienstfehler({ status: 429 })).toBe(false)
    expect(istDienstfehler({})).toBe(false)
  })
})
