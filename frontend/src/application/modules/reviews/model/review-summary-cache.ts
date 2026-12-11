import { useEffect, useState } from 'react'

import { loadReviews, type ReviewTargetType } from '../api'

export type ReviewSummaryData = {
  average: number
  total: number
  latestText: string
}

const cache = new Map<string, Promise<ReviewSummaryData>>()

function keyFor(targetType: ReviewTargetType, targetId: string) {
  return `${targetType}:${targetId}`
}

export function loadReviewSummary(targetType: ReviewTargetType, targetId: string): Promise<ReviewSummaryData> {
  const key = keyFor(targetType, targetId)
  const cached = cache.get(key)
  if (cached) return cached

  const promise = loadReviews(targetType, targetId, 1, 0)
    .then((page) => ({
      average: page.averageRating,
      total: page.total,
      latestText: page.items[0]?.text ?? ''
    }))
    .catch((error) => {
      cache.delete(key)
      throw error
    })
  cache.set(key, promise)
  return promise
}

export function invalidateReviewSummary(targetType: ReviewTargetType, targetId: string) {
  cache.delete(keyFor(targetType, targetId))
}

export function useReviewSummary(targetType: ReviewTargetType, targetId: string) {
  const [summary, setSummary] = useState<ReviewSummaryData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    setLoading(true)
    void loadReviewSummary(targetType, targetId)
      .then((data) => {
        if (active) setSummary(data)
      })
      .catch(() => {
        if (active) setSummary({ average: 0, total: 0, latestText: '' })
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [targetId, targetType])

  return { summary, loading }
}
