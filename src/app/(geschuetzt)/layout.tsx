import { MobileLeiste } from '@/features/rahmen/mobile-leiste'
import { Seitenleiste } from '@/features/rahmen/seitenleiste'
import { SidebarProvider } from '@/components/ui/sidebar'
import { angemeldetenNutzerHolen } from '@/lib/auth/zugang'

// Rahmen des geschützten Bereichs (docs/app-shell.md). Jede Seite darunter bindet ihre
// Hinweisleiste selbst ein, damit sie beim Seitenwechsel neu erzeugt wird.
export default async function GeschuetztesLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const nutzer = await angemeldetenNutzerHolen()

  return (
    // „open“ ohne „onOpenChange“: Am Desktop ist die Seitenleiste immer offen und nicht einklappbar.
    <SidebarProvider open>
      <a
        href="#inhalt"
        className="sr-only focus-visible:not-sr-only focus-visible:fixed focus-visible:top-2 focus-visible:left-2 focus-visible:z-50 focus-visible:rounded-md focus-visible:bg-background focus-visible:px-3 focus-visible:py-2 focus-visible:text-sm focus-visible:ring-2 focus-visible:ring-ring"
      >
        Zum Inhalt springen
      </a>
      <Seitenleiste email={nutzer.email ?? ''} />
      <div className="flex min-w-0 flex-1 flex-col">
        <MobileLeiste />
        <main id="inhalt" tabIndex={-1} className="w-full max-w-5xl flex-1 px-4 py-8 outline-none sm:px-8">
          {children}
        </main>
      </div>
    </SidebarProvider>
  )
}
