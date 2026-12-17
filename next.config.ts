import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // Ohne diese Zeile stehen Argumente von Server Actions (Passwörter, IBAN) im Dev-Log (SEC-05).
  logging: { serverFunctions: false },
  // Next.js legt AGENTS.md nicht mehr an; Claude liest CLAUDE.md (siehe Handoff).
  agentRules: false,
  experimental: { agentUpgrade: false },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          // Das Anmeldeformular darf nicht in fremde Seiten eingebettet werden (SEC-06).
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'origin-when-cross-origin' },
        ],
      },
    ]
  },
}

export default nextConfig
