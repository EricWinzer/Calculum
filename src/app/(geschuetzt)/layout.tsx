import { Logo } from '@/components/marke/logo'
import { AbmeldenKnopf } from '@/features/konto/abmelden-knopf'
import { angemeldetenNutzerHolen } from '@/lib/auth/zugang'

// Vorläufiger Rahmen bis PROJ-2 (docs/app-shell.md).
export default async function GeschuetztesLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const nutzer = await angemeldetenNutzerHolen()

  return (
    <div className="min-h-screen">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b bg-card px-4 py-3 sm:px-6">
        <Logo className="items-start" />
        <div className="flex min-w-0 items-center gap-3">
          <span className="truncate text-sm text-muted-foreground">{nutzer.email}</span>
          <AbmeldenKnopf />
        </div>
      </header>
      <main className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  )
}
