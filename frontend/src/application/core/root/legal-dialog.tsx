import { useEffect, useRef } from 'react'
import { ShieldCheck, X } from 'lucide-react'

import { Button } from '@/library/ui'

export type LegalKind = 'privacy'

type LegalDialogProps = {
  kind: LegalKind | null
  onDismiss: () => void
}

const content = {
  privacy: {
    label: 'Документы',
    title: 'Политика обработки персональных данных',
    lead: 'Как мы обращаемся с данными аккаунта и бронирования.',
    paragraphs: [
      'Оператор персональных данных — InnStack. По вопросам обработки данных и отзыва согласия можно написать на hello@innstack.ru.',
      'Мы обрабатываем данные аккаунта и сведения о бронировании, необходимые для входа, выбора отеля и оформления поездки. Эти данные используются только для предоставления доступа и поддержки пользователей.',
      'Правовое основание обработки — ваше согласие и необходимость исполнения договора. Мы не используем данные для рассылок без отдельного согласия и не передаём их третьим лицам, кроме случаев, предусмотренных законом.',
      'Согласие можно отозвать в любое время, написав на hello@innstack.ru. После отзыва мы прекращаем обработку, если нет других законных оснований.',
      'Мы принимаем организационные и технические меры для защиты данных и храним их не дольше, чем это нужно для цели обработки.'
    ]
  }
} as const

export default function LegalDialog({ kind, onDismiss }: LegalDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const copy = content.privacy

  useEffect(() => {
    const dialog = dialogRef.current

    if (!dialog) {
      return
    }

    if (kind && !dialog.open) {
      dialog.showModal()
    }

    if (!kind && dialog.open) {
      dialog.close()
    }
  }, [kind])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby='legal-title'
      onClose={onDismiss}
      onClick={(event) => {
        if (event.target === dialogRef.current) {
          onDismiss()
        }
      }}
    >
      <div className='border-t-4 border-accent p-6 sm:p-8'>
        <div className='flex items-start justify-between gap-6'>
          <div className='flex items-center gap-3'>
            <span className='flex size-10 items-center justify-center rounded-lg bg-accent-soft text-accent-deep'>
              <ShieldCheck aria-hidden='true' className='size-5' />
            </span>
            <span className='text-[10px] font-semibold tracking-[0.14em] text-muted uppercase'>{copy.label}</span>
          </div>
          <button
            type='button'
            onClick={onDismiss}
            className='flex size-10 shrink-0 items-center justify-center rounded-md border border-line text-muted transition-colors hover:border-ink hover:text-ink'
            aria-label='Закрыть документ'
          >
            <X aria-hidden='true' className='size-4' />
          </button>
        </div>

        <h2
          id='legal-title'
          className='mt-7 text-[1.75rem] font-medium leading-[1.05] tracking-[-0.045em] sm:text-[2.15rem]'
        >
          {copy.title}
        </h2>
        <p className='mt-4 text-sm leading-6 text-muted'>{copy.lead}</p>

        <div className='mt-6 space-y-4 text-sm leading-6 text-muted'>
          {copy.paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>

        <Button variant='dark' className='mt-8 w-full' onClick={onDismiss}>
          Понятно
        </Button>
      </div>
    </dialog>
  )
}
