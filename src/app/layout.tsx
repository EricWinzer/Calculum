import type { Metadata } from 'next'
import { Inter, JetBrains_Mono } from 'next/font/google'
import './globals.css'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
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
    <html lang="de" className={cn('font-sans', inter.variable, jetbrainsMono.variable)}>
      <body className="antialiased">
        <TooltipProvider>{children}</TooltipProvider>
        {/* Hell/Dunkel kommt mit PROJ-2; bis dahin folgen die Toasts der hellen Oberfläche. */}
        <Toaster position="bottom-right" theme="light" />
      </body>
    </html>
  )
}
