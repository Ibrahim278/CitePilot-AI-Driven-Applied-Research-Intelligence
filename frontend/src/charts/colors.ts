import type { Discipline } from '../types'

/** Field colours as hex (SVG fills cannot read CSS variables). Same as the favicon. */
export const FIELD_COLORS: Record<Discipline, string> = {
  mechanical: '#f08c00',
  civil: '#2f9e44',
  electrical: '#1c7ed6',
  health_care: '#d6336c',
  other: '#adb5bd',
}

/** Categorical slots in fixed order (validated palette). Paper n always gets slot n. */
export const SERIES_COLORS = ['#257de0', '#f47230', '#00b894', '#f2a600']
