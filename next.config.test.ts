// @vitest-environment node
import { describe, expect, it } from 'vitest'
import nextConfig from './next.config'

describe('next.config', () => {
  // Next.js schreibt sonst im Entwicklungsmodus E-Mail, Passwort und Firmendaten ins Log (SEC-05).
  it('protokolliert keine Argumente von Server Actions', () => {
    expect(nextConfig.logging).toEqual({ serverFunctions: false })
  })
})
