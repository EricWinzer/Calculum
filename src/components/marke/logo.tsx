import Image from 'next/image'
import { cn } from '@/lib/utils'

// ARIES-Logo mit Produktname. PROJ-2 nutzt die Komponente in der Seitenleiste.
export function Logo({ className }: { className?: string }) {
  return (
    <div className={cn('flex flex-col items-center gap-1', className)}>
      <Image src="/brand/aries.svg" alt="ARIES Büroservice" width={171} height={60} loading="eager" className="dark:hidden" />
      <Image src="/brand/aries-dunkel.svg" alt="ARIES Büroservice" width={171} height={60} loading="eager" className="hidden dark:block" />
      <span className="text-base font-semibold">Calculum</span>
    </div>
  )
}
