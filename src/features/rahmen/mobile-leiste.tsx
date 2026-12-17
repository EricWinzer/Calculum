import Link from 'next/link'
import { Logo } from '@/components/marke/logo'
import { SidebarTrigger } from '@/components/ui/sidebar'

// Schmale Leiste oben, nur unter 768 px: kleines Logo und der Knopf „Navigation öffnen“ (AC-14).
export function MobileLeiste() {
  return (
    <header className="flex items-center justify-between border-b bg-card px-4 py-2 md:hidden">
      <Link href="/" aria-label="Calculum, zur Startseite">
        <Logo groesse="klein" />
      </Link>
      <SidebarTrigger className="size-10" />
    </header>
  )
}
