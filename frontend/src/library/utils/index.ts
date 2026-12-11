import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      radius: [(value: string) => value === 'card']
    }
  }
})

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs))
