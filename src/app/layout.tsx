import type { Metadata } from 'next'
import { Inter, JetBrains_Mono } from 'next/font/google'
import './globals.css'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { DarstellungAnbieter } from '@/lib/darstellung/darstellung'
import { DarstellungSkript } from '@/lib/darstellung/darstellung-skript'
import { cn } from '@/lib/utils'

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' })
const jetbrainsMono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono' })

export const metadata: Metadata = {
  title: { default: 'Calculum', template: '%s · Calculum' },
  description: 'Rechnungen schreiben mit Calculum',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="de" suppressHydrationWarning className={cn('font-sans', inter.variable, jetbrainsMono.variable)}>
      <head>
        <DarstellungSkript />
      </head>
      <body className="antialiased">
        <DarstellungAnbieter>
          <TooltipProvider>{children}</TooltipProvider>
          <Toaster position="bottom-right" />
        </DarstellungAnbieter>
      </body>
    </html>
  )
}
