import { authenticatedFetch } from '@/application/modules/auth/api'

export type ReviewTargetType = 'hotel' | 'room'

export type Review = {
  id: string
  target: {
    type: ReviewTargetType
    id: string
  }
  author: {
    name: string
  }
  rating: number
  text: string
  createdAt: string
}

export type ReviewsPage = {
  items: Review[]
  total: number
  averageRating: number
  limit: number
  offset: number
}

type ReviewsPayload = {
  result?: ReviewsPage
  error?: { title?: string }
}

type CreateReviewPayload = {
  result?: Review
  error?: { title?: string; data?: unknown }
}

export async function loadReviews(
  targetType: ReviewTargetType,
  targetId: string,
  limit = 5,
  offset = 0,
  signal?: AbortSignal
): Promise<ReviewsPage> {
  const search = new URLSearchParams({
    target_type: targetType,
    target_id: targetId,
    limit: String(limit),
    offset: String(offset),
    sort: 'desc'
  })
  const response = await authenticatedFetch(`/api/v1/reviews?${search}`, { signal })
  const payload = (await response.json().catch(() => null)) as ReviewsPayload | null

  if (!response.ok || !payload?.result) {
    throw new Error(payload?.error?.title ?? 'Не удалось загрузить отзывы.')
  }

  return payload.result
}

export async function createReview(input: {
  targetType: ReviewTargetType
  targetId: string
  rating: number
  text: string
}): Promise<Review> {
  const response = await authenticatedFetch('/api/v1/reviews', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      target_type: input.targetType,
      target_id: input.targetId,
      rating: input.rating,
      text: input.text
    })
  })
  const payload = (await response.json().catch(() => null)) as CreateReviewPayload | null

  if (!response.ok || !payload?.result) {
    throw new Error(
      typeof payload?.error?.data === 'string'
        ? payload.error.data
        : (payload?.error?.title ?? 'Не удалось отправить отзыв.')
    )
  }

  return payload.result
}
