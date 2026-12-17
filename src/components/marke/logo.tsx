import Image from 'next/image'
import { cn } from '@/lib/utils'

// ARIES-Logo mit Produktname. „klein“ (halbe Höhe, Name neben dem Bild) für die mobile Leiste.
export function Logo({ className, groesse = 'normal' }: { className?: string; groesse?: 'normal' | 'klein' }) {
  const klein = groesse === 'klein'
  const breite = klein ? 86 : 171
  const hoehe = klein ? 30 : 60
  return (
    <div className={cn('flex gap-1', klein ? 'items-center gap-2' : 'flex-col items-center', className)}>
      <Image src="/brand/aries.svg" alt="ARIES Büroservice" width={breite} height={hoehe} loading="eager" className="dark:hidden" />
      <Image src="/brand/aries-dunkel.svg" alt="ARIES Büroservice" width={breite} height={hoehe} loading="eager" className="hidden dark:block" />
      <span className={cn('font-semibold', klein ? 'text-sm' : 'text-base')}>Calculum</span>
    </div>
  )
}
