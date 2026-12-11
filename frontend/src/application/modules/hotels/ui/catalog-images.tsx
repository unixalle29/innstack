import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronLeft, ChevronRight, Images, X } from 'lucide-react'

import { cn } from '@/library/utils'

import { loadCatalogAssetImages, type CatalogAssetTargetType } from '../api'

export function useCatalogImages(targetType: CatalogAssetTargetType, targetId: string, limit = 5) {
  const [images, setImages] = useState<string[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!targetId) {
      setImages([])
      setLoading(false)
      return
    }

    let active = true
    setLoading(true)
    setImages([])

    void loadCatalogAssetImages(targetType, targetId, limit)
      .then((items) => {
        if (active) {
          setImages(items)
        }
      })
      .catch(() => {
        if (active) {
          setImages([])
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [limit, targetId, targetType])

  return { images, loading }
}

export function AssetImage({
  src,
  alt,
  className,
  imageClassName,
  priority = false
}: {
  src?: string
  alt: string
  className?: string
  imageClassName?: string
  priority?: boolean
}) {
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    setLoaded(false)
  }, [src])

  return (
    <span
      className={cn(
        'relative block overflow-hidden bg-[linear-gradient(135deg,#e5dfd5_0%,#cfc7bb_52%,#b8ada0_100%)]',
        className
      )}
    >
      {src && (
        <img
          src={src}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          decoding='async'
          onLoad={() => setLoaded(true)}
          className={cn(
            'absolute inset-0 h-full w-full object-cover transition-[opacity,transform] duration-700 ease-out',
            loaded ? 'scale-100 opacity-100' : 'scale-[1.035] opacity-0',
            imageClassName
          )}
        />
      )}
      {!loaded && <span className='absolute inset-0 animate-pulse bg-white/10' aria-hidden='true' />}
    </span>
  )
}

function PhotoLightbox({
  images,
  index,
  alt,
  onClose,
  onSelect
}: {
  images: string[]
  index: number
  alt: string
  onClose: () => void
  onSelect: (nextIndex: number) => void
}) {
  const current = images[index]

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
      if (event.key === 'ArrowLeft') onSelect((index - 1 + images.length) % images.length)
      if (event.key === 'ArrowRight') onSelect((index + 1) % images.length)
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [images.length, index, onClose, onSelect])

  return createPortal(
    <div
      role='dialog'
      aria-modal='true'
      aria-label={`Фотографии: ${alt}`}
      className='fixed inset-0 z-[90] bg-ink/96 backdrop-blur-sm'
      onClick={onClose}
    >
      <div className='relative flex h-full flex-col' onClick={(event) => event.stopPropagation()}>
        <div className='flex items-center justify-between gap-4 px-4 py-4 text-white sm:px-6'>
          <p className='text-xs font-medium text-white/60'>
            {index + 1} / {images.length}
          </p>
          <p className='min-w-0 truncate text-sm font-medium text-white/85'>{alt}</p>
          <button
            type='button'
            onClick={onClose}
            aria-label='Закрыть галерею'
            className='flex size-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20'
          >
            <X aria-hidden='true' className='size-5' />
          </button>
        </div>

        <div className='relative flex min-h-0 flex-1 items-center justify-center px-4 pb-4 sm:px-16'>
          {images.length > 1 && (
            <button
              type='button'
              onClick={() => onSelect((index - 1 + images.length) % images.length)}
              aria-label='Предыдущее фото'
              className='absolute left-3 z-10 flex size-11 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 sm:left-6'
            >
              <ChevronLeft aria-hidden='true' className='size-6' />
            </button>
          )}
          <img
            src={current}
            alt={`${alt} — фото ${index + 1}`}
            className='max-h-full max-w-full rounded-xl object-contain shadow-[0_30px_90px_rgb(0_0_0_/_0.35)]'
          />
          {images.length > 1 && (
            <button
              type='button'
              onClick={() => onSelect((index + 1) % images.length)}
              aria-label='Следующее фото'
              className='absolute right-3 z-10 flex size-11 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 sm:right-6'
            >
              <ChevronRight aria-hidden='true' className='size-6' />
            </button>
          )}
        </div>

        {images.length > 1 && (
          <div className='flex gap-2 overflow-x-auto px-4 pb-4 sm:justify-center sm:px-6 sm:pb-6'>
            {images.map((image, imageIndex) => (
              <button
                key={`${image}-${imageIndex}`}
                type='button'
                onClick={() => onSelect(imageIndex)}
                aria-label={`Открыть фото ${imageIndex + 1}`}
                aria-current={imageIndex === index}
                className={cn(
                  'relative h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition-all duration-200 sm:h-16 sm:w-24',
                  imageIndex === index ? 'border-white' : 'border-transparent opacity-55 hover:opacity-100'
                )}
              >
                <img src={image} alt='' className='h-full w-full object-cover' />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>,
    document.body
  )
}

const mosaicSlotClasses = [
  'col-span-2 row-span-2 h-56 sm:h-full',
  'h-24 sm:h-full',
  'h-24 sm:h-full',
  'h-24 sm:h-full',
  'h-24 sm:h-full'
]

export function PhotoMosaic({
  images,
  alt,
  className,
  priority = false
}: {
  images: string[]
  alt: string
  className?: string
  priority?: boolean
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null)

  useEffect(() => {
    setActiveIndex(null)
  }, [images])

  return (
    <>
      <div className={cn('grid grid-cols-2 gap-1.5 sm:grid-cols-4 sm:grid-rows-2', className)}>
        {mosaicSlotClasses.map((slotClass, index) => {
          const image = images[index]
          return (
            <button
              key={index}
              type='button'
              disabled={!image}
              onClick={() => image && setActiveIndex(index)}
              aria-label={image ? `Открыть фото ${index + 1}` : undefined}
              className={cn(
                'group relative overflow-hidden rounded-xl bg-card text-left outline-none ring-accent transition-all duration-300 focus-visible:ring-2',
                slotClass,
                image && 'cursor-zoom-in'
              )}
            >
              <AssetImage
                src={image}
                alt={`${alt} — фото ${index + 1}`}
                priority={priority && index === 0}
                className='h-full w-full'
                imageClassName='transition-transform duration-700 ease-out group-hover:scale-[1.045]'
              />
              {index === 0 && images.length > 0 && (
                <span className='pointer-events-none absolute bottom-3 left-3 flex items-center gap-1.5 rounded-full bg-ink/80 px-2.5 py-1.5 text-[10px] font-medium text-white shadow-sm backdrop-blur-sm'>
                  <Images aria-hidden='true' className='size-3' />
                  {images.length} фото
                </span>
              )}
            </button>
          )
        })}
      </div>
      {activeIndex !== null && (
        <PhotoLightbox
          images={images}
          index={activeIndex}
          alt={alt}
          onClose={() => setActiveIndex(null)}
          onSelect={setActiveIndex}
        />
      )}
    </>
  )
}

export function PhotoStrip({ images, alt, className }: { images: string[]; alt: string; className?: string }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const slots = [0, 1, 2, 3]

  useEffect(() => {
    setActiveIndex(null)
  }, [images])

  return (
    <>
      <div className={cn('grid h-40 grid-cols-4 grid-rows-2 gap-1.5 sm:h-44', className)}>
        {slots.map((index) => {
          const image = images[index]
          return (
            <button
              key={index}
              type='button'
              disabled={!image}
              onClick={() => image && setActiveIndex(index)}
              aria-label={image ? `Открыть фото ${index + 1}` : undefined}
              className={cn(
                'group relative overflow-hidden rounded-xl bg-card text-left outline-none ring-accent transition-all duration-300 focus-visible:ring-2',
                index === 0 ? 'col-span-2 row-span-2' : '',
                image && 'cursor-zoom-in'
              )}
            >
              <AssetImage
                src={image}
                alt={`${alt} — фото ${index + 1}`}
                className='h-full w-full'
                imageClassName='transition-transform duration-700 ease-out group-hover:scale-[1.045]'
              />
            </button>
          )
        })}
      </div>
      {activeIndex !== null && (
        <PhotoLightbox
          images={images}
          index={activeIndex}
          alt={alt}
          onClose={() => setActiveIndex(null)}
          onSelect={setActiveIndex}
        />
      )}
    </>
  )
}
