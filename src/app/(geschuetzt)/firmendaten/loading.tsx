import { Skeleton } from '@/components/ui/skeleton'

export default function FirmendatenLaden() {
  return (
    <div className="flex max-w-2xl flex-col gap-8" role="status" aria-label="Firmendaten werden geladen">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      {Array.from({ length: 5 }, (_, i) => (
        <div key={i} className="flex flex-col gap-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-9 w-full" />
        </div>
      ))}
    </div>
  )
}
