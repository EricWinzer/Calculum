import { Skeleton } from '@/components/ui/skeleton'

export default function KundeLaden() {
  return (
    <div className="flex flex-col gap-8" role="status" aria-label="Kunde wird geladen">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-64 max-w-full" />
        <Skeleton className="h-4 w-32" />
      </div>
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-32 w-full" />
      <Skeleton className="h-40 w-full" />
    </div>
  )
}
