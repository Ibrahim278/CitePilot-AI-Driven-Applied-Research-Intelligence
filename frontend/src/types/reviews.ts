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
