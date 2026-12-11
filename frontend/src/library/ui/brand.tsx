type BrandProps = {
  href?: string
  inverse?: boolean
}

export default function Brand({ href = '/', inverse = false }: BrandProps) {
  return (
    <a href={href} className='flex shrink-0 items-center gap-2.5' aria-label='InnStack — на главную'>
      <span
        className={`relative flex size-9 items-center justify-center rounded-md text-[11px] font-semibold tracking-[-0.08em] ${
          inverse ? 'bg-card text-ink' : 'bg-ink text-card'
        }`}
      >
        is
        <span className='absolute right-1.5 top-1.5 size-1.5 rounded-[1px] bg-accent' />
      </span>
      <span className={inverse ? 'text-[1.3rem] font-semibold tracking-[-0.055em] text-white' : 'text-[1.3rem] font-semibold tracking-[-0.055em]'}>
        innstack
      </span>
    </a>
  )
}
