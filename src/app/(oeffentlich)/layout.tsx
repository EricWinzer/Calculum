import { Logo } from '@/components/marke/logo'
import { Card, CardContent } from '@/components/ui/card'

export default function OeffentlichesLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-4">
      <Logo />
      <Card className="w-full max-w-sm">
        <CardContent className="flex flex-col gap-6 px-4 py-6 sm:px-6">{children}</CardContent>
      </Card>
    </main>
  )
}
