import { useState } from 'react'
import { Building2, MapPin } from 'lucide-react'

import { cn } from '@/library/utils'

export function AdminMapPreview({
  latitude,
  longitude,
  name,
  className
}: {
  latitude: number
  longitude: number
  name: string
  className?: string
}) {
  const [failed, setFailed] = useState(false)
  const url = `https://static-maps.yandex.ru/1.x/?ll=${longitude},${latitude}&z=15&l=map&size=650,200`

  return (
    <div className={cn('relative overflow-hidden bg-paper-deep', className)}>
      {!failed ? (
        <img src={url} alt={`Расположение: ${name}`} loading='lazy' onError={() => setFailed(true)} className='h-full w-full object-cover' />
      ) : (
        <div className='flex h-full items-center justify-center gap-2 text-[10px] text-muted'>
          <MapPin aria-hidden='true' className='size-4 text-accent' />
          {latitude.toFixed(4)}, {longitude.toFixed(4)}
        </div>
      )}
      {!failed && (
        <span className='pointer-events-none absolute left-1/2 top-1/2 z-10 flex -translate-x-1/2 -translate-y-full flex-col items-center'>
          <span className='flex size-8 items-center justify-center rounded-md border border-white/20 bg-accent text-white shadow-[0_8px_20px_rgb(25_21_36_/_0.32)]'>
            <Building2 aria-hidden='true' className='size-4' strokeWidth={1.8} />
          </span>
          <span className='-mt-1 size-2 rotate-45 bg-accent' />
        </span>
      )}
    </div>
  )
}
