// Mirrors backend/app/schemas/reviews.py. Human reviews only; never mix in AI reviews.

export interface ReviewIn {
  rating: number
  text: string
  reviewer?: string | null
}

export interface Review {
  id: number
  paper_id: string
  rating: number
  text: string
  reviewer: string | null
  created_at: string
}

export interface ReviewSummary {
  paper_id: string
  average: number | null
  count: number
  reviews: Review[]
}

/** A review by others that a journal or preprint platform published. Never AI-generated. */
export interface PublicReview {
  source: 'crossref' | 'europe_pmc'
  kind: 'review' | 'editor_report' | 'decision' | 'author_response' | 'evaluations'
  title: string
  reviewers: string[]
  date: string | null
  url: string
  doi: string | null
  stage: string | null
}

export interface PublicReviews {
  paper_id: string
  reviews: PublicReview[]
  sources_checked: string[]
  fetched_at: string
}
