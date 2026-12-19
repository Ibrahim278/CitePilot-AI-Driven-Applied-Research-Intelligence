// Mirrors backend/app/schemas/ai.py. Keep the two in sync.
// Everything here is AI-generated and must be labelled as such in the UI (CLAUDE.md rule 3).

export interface AIContent {
  ai_generated: true
  model: string
  generated_at: string
}

export interface PaperSummary extends AIContent {
  paper_id: string
  objective: string
  method: string
  results: string
  limitations: string
  based_on: string
}

export interface Citation {
  number: number
  paper_id: string
  title: string
  year: number | null
}

export interface Answer extends AIContent {
  question: string
  /** Markdown with [n] markers that match `citations`. */
  text: string
  citations: Citation[]
}

export type EvidenceStrength = 'strong' | 'moderate' | 'weak' | 'unclear'

export interface AIReview extends AIContent {
  paper_id: string
  strengths: string[]
  weaknesses: string[]
  limitations: string[]
  evidence: EvidenceStrength
  evidence_reason: string
  based_on: string
}
