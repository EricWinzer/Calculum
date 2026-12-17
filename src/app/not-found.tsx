import Link from 'next/link'
import { Logo } from '@/components/marke/logo'
import { buttonVariants } from '@/components/ui/button'

// Unbekannte Adresse, ohne Rahmen (AC-5). Ohne Anmeldung leitet der Proxy schon vorher um (AC-6).
export default function NichtGefunden() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
      <Logo />
      <h1 className="text-2xl font-semibold">Seite nicht gefunden</h1>
      <p className="text-sm text-muted-foreground">Diese Adresse gibt es in Calculum nicht.</p>
      <Link href="/" className={buttonVariants({ size: 'lg' })}>
        Zur Startseite
      </Link>
    </main>
  )
}
