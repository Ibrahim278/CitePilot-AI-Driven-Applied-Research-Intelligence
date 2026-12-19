// Mirrors backend/app/schemas/ai.py. Keep the two in sync.
// Everything here is AI-generated and must be labelled as such in the UI (CLAUDE.md rule 3).

import type { Discipline } from './paper'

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

export interface InsightItem {
  title: string
  from_field: Exclude<Discipline, 'other'> | null
  to_field: Exclude<Discipline, 'other'> | null
  /** Plain text with [n] markers that match `Insights.citations`. */
  text: string
}

/** Cross-field connections, transferable methods and research gaps (F8). */
export interface Insights extends AIContent {
  question: string
  connections: InsightItem[]
  methods: InsightItem[]
  gaps: InsightItem[]
  citations: Citation[]
}

export interface TermExplanation {
  term: string
  meaning: string
  equivalents: string[]
  analogy: string
}

/** A paper's terms explained in another field's words (F7). */
export interface TermTranslation extends AIContent {
  paper_id: string
  to_field: Exclude<Discipline, 'other'>
  terms: TermExplanation[]
  based_on: string
}

/** AI summary of how 2 to 4 papers differ (F21). */
export interface Comparison extends AIContent {
  /** Markdown with [n] markers that match `citations`. */
  text: string
  citations: Citation[]
}

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

/** One assistant turn, answered only from the given papers (F10). */
export interface ChatReply extends AIContent {
  text: string
  citations: Citation[]
  covered: boolean
}
