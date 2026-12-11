import { useEffect, useState } from 'react'
import { Building2 } from 'lucide-react'

import { cn } from '@/library/utils'

export function AdminPhoto({ src, alt, className, iconClassName }: { src?: string; alt: string; className?: string; iconClassName?: string }) {
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setFailed(false)
  }, [src])

  return (
    <div className={cn('overflow-hidden bg-paper-deep', className)}>
      {src && !failed ? (
        <img
          src={src}
          alt={alt}
          onError={() => setFailed(true)}
          className='h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.035]'
        />
      ) : (
        <div className='flex h-full w-full items-center justify-center text-muted/35'>
          <Building2 aria-hidden='true' className={cn('size-8', iconClassName)} strokeWidth={1.4} />
        </div>
      )}
    </div>
  )
}
