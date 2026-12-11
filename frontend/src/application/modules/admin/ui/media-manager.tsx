import { useCallback, useEffect, useRef, useState } from 'react'
import { ImagePlus, Loader2, Trash2, UploadCloud } from 'lucide-react'

import {
  deleteAdminAsset,
  loadAdminAssetUrl,
  loadAdminAssets,
  uploadAdminAsset,
  type AdminAsset
} from '@/application/modules/admin/api/admin.api'
import { ConfirmDialog, InlineNotice } from '@/application/modules/admin/ui/admin-ui'
import { cn } from '@/library/utils'

const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp']
const MAX_SIZE = 10 * 1024 * 1024

type AssetView = {
  asset: AdminAsset
  url?: string
}

export function MediaManager({
  targetType,
  targetId,
  onChange
}: {
  targetType: 'hotel' | 'room'
  targetId?: string
  onChange?: () => void
}) {
  const [assets, setAssets] = useState<AssetView[]>([])
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadStatus, setUploadStatus] = useState('')
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<AdminAsset | null>(null)
  const [deleting, setDeleting] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const refresh = useCallback(async () => {
    if (!targetId) {
      setAssets([])
      return
    }
    setLoading(true)
    setError('')
    try {
      const page = await loadAdminAssets(targetType, targetId)
      const withUrls = await Promise.all(
        page.items.map(async (asset) => {
          try {
            const download = await loadAdminAssetUrl(asset.id)
            return { asset, url: download.url }
          } catch {
            return { asset }
          }
        })
      )
      setAssets(withUrls)
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Не удалось загрузить фотографии.')
    } finally {
      setLoading(false)
    }
  }, [targetId, targetType])

  useEffect(() => {
    void refresh()
  }, [refresh])

  async function handleFiles(files: FileList | File[]) {
    if (!targetId) return
    const list = Array.from(files)
    if (list.length === 0) return

    const invalid = list.find((file) => !ACCEPTED.includes(file.type) || file.size > MAX_SIZE || file.size === 0)
    if (invalid) {
      setError('Подойдут JPEG, PNG и WEBP — каждый файл до 10 МБ.')
      return
    }

    setUploading(true)
    setError('')
    try {
      for (const [index, file] of list.entries()) {
        setUploadStatus(list.length > 1 ? `Загружаем ${index + 1} из ${list.length}` : 'Загружаем фото')
        await uploadAdminAsset(targetType, targetId, file)
      }
      await refresh()
      onChange?.()
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Не удалось загрузить фотографию.')
    } finally {
      setUploading(false)
      setUploadStatus('')
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return
    const target = deleteTarget
    setDeleteTarget(null)
    setDeleting(true)
    setError('')
    setAssets((current) => current.filter(({ asset }) => asset.id !== target.id))
    try {
      await deleteAdminAsset(target.id)
      onChange?.()
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Не удалось удалить фотографию.')
      await refresh()
    } finally {
      setDeleting(false)
    }
  }

  if (!targetId) return null

  return (
    <div className='space-y-3'>
      {error && <InlineNotice tone='error' onClose={() => setError('')}>{error}</InlineNotice>}

      <div
        role='button'
        tabIndex={0}
        onClick={() => !uploading && inputRef.current?.click()}
        onKeyDown={(event) => {
          if (!uploading && (event.key === 'Enter' || event.key === ' ')) {
            event.preventDefault()
            inputRef.current?.click()
          }
        }}
        onDragOver={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault()
          setDragging(false)
          if (!uploading) void handleFiles(event.dataTransfer.files)
        }}
        className={cn(
          'flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-5 py-7 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30',
          dragging ? 'border-accent bg-accent-soft' : 'border-line bg-paper/45 hover:border-accent/45 hover:bg-paper/70',
          uploading && 'cursor-wait'
        )}
      >
        <span className={cn('flex size-11 items-center justify-center rounded-lg border bg-card transition-colors', dragging ? 'border-accent/30 text-accent-deep' : 'border-line text-muted')}>
          {uploading ? <Loader2 aria-hidden='true' className='size-5 animate-spin' /> : <UploadCloud aria-hidden='true' className='size-5' />}
        </span>
        <p className='mt-3 text-sm font-medium text-ink'>{uploading ? uploadStatus : dragging ? 'Отпустите фотографии' : 'Перетащите фото сюда'}</p>
        <p className='mt-1 text-[11px] leading-5 text-muted'>Или выберите файлы · JPEG, PNG, WEBP до 10 МБ</p>
        {!uploading && <span className='mt-3 inline-flex h-9 items-center rounded-lg bg-ink px-3.5 text-xs font-medium text-white'>Выбрать файлы</span>}
      </div>

      <input
        ref={inputRef}
        type='file'
        accept={ACCEPTED.join(',')}
        multiple
        className='hidden'
        onChange={(event) => {
          if (event.target.files) void handleFiles(event.target.files)
        }}
      />

      {loading ? (
        <div className='grid grid-cols-2 gap-2 sm:grid-cols-3'>
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className='aspect-[4/3] animate-pulse rounded-lg bg-paper-deep/60' />
          ))}
        </div>
      ) : assets.length > 0 ? (
        <>
          <div className='grid grid-cols-2 gap-2 sm:grid-cols-3'>
            {assets.map(({ asset, url }) => (
              <div key={asset.id} className='group relative aspect-[4/3] overflow-hidden rounded-lg border border-line bg-paper-deep/40'>
                {url ? (
                  <img src={url} alt='' loading='lazy' className='h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]' />
                ) : (
                  <span className='flex h-full items-center justify-center text-muted'><ImagePlus aria-hidden='true' className='size-5' /></span>
                )}
                <button
                  type='button'
                  onClick={() => setDeleteTarget(asset)}
                  className='absolute right-2 top-2 flex size-8 items-center justify-center rounded-lg bg-ink/65 text-white opacity-100 backdrop-blur-sm transition-opacity hover:bg-rose-600 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100'
                  aria-label={`Удалить ${asset.file.name}`}
                >
                  <Trash2 aria-hidden='true' className='size-3.5' />
                </button>
              </div>
            ))}
          </div>
          <p className='text-[10px] text-muted'>{assets.length} фото в галерее</p>
        </>
      ) : (
        <p className='text-[11px] text-muted'>Пока нет фотографий — добавьте первую.</p>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title='Удалить фотографию?'
        description={deleteTarget ? `«${deleteTarget.file.name}» исчезнет из галереи.` : ''}
        confirmLabel='Удалить'
        loading={deleting}
        onConfirm={() => void handleDelete()}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  )
}
