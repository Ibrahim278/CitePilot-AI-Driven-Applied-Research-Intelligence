// Citation export (F9). Built only from the paper's own record: no field is invented.
// Missing parts are left out rather than guessed.

import type { Paper } from '../types'

export type CitationStyle = 'apa' | 'ieee' | 'vancouver' | 'bibtex'

export const STYLE_LABELS: Record<CitationStyle, string> = {
  apa: 'APA 7',
  ieee: 'IEEE',
  vancouver: 'Vancouver',
  bibtex: 'BibTeX',
}

interface Name {
  given: string[]
  family: string
}

/** "Ayesha B. Khan" -> given ["Ayesha", "B."], family "Khan"; "Khan, Ayesha" also works. */
export function splitName(full: string): Name {
  const clean = full.trim().replace(/\s+/g, ' ')
  if (clean.includes(',')) {
    const [family, given] = clean.split(',', 2).map((s) => s.trim())
    return { family, given: given ? given.split(' ') : [] }
  }
  const parts = clean.split(' ')
  return { family: parts.pop() ?? clean, given: parts }
}

const initial = (g: string) => g.replace(/[^\p{L}-]/gu, '').split('-').filter(Boolean).map((p) => `${p[0].toUpperCase()}.`).join('-')

function link(p: Paper): string | null {
  if (p.doi) return `https://doi.org/${p.doi}`
  if (p.arxiv_id) return `https://arxiv.org/abs/${p.arxiv_id}`
  if (p.pubmed_id) return `https://pubmed.ncbi.nlm.nih.gov/${p.pubmed_id}/`
  return p.url
}

const end = (s: string) => (/[.?!]$/.test(s) ? s : `${s}.`)

function apa(p: Paper): string {
  const names = p.authors.map((a) => splitName(a.name)).map((n) => [n.family, n.given.map(initial).join(' ')].filter(Boolean).join(', '))
  let authors = ''
  if (names.length === 1) authors = names[0]
  else if (names.length > 1 && names.length <= 20) authors = `${names.slice(0, -1).join(', ')}, & ${names[names.length - 1]}`
  else if (names.length > 20) authors = `${names.slice(0, 19).join(', ')}, . . . ${names[names.length - 1]}`
  const year = `(${p.year ?? 'n.d.'})`
  const parts = authors ? [`${end(authors)} ${year}.`, end(p.title)] : [`${end(p.title)} ${year}.`]
  if (p.venue) parts.push(end(p.venue))
  const url = link(p)
  if (url) parts.push(url)
  return parts.join(' ')
}

function ieee(p: Paper): string {
  const names = p.authors.map((a) => splitName(a.name)).map((n) => [...n.given.map(initial), n.family].join(' '))
  let authors = ''
  if (names.length > 6) authors = `${names[0]} et al.`
  else if (names.length > 2) authors = `${names.slice(0, -1).join(', ')}, and ${names[names.length - 1]}`
  else authors = names.join(' and ')
  const bits = [authors && `${authors},`, `"${p.title},"`, p.venue && `${p.venue},`, p.year ? `${p.year}.` : ''].filter(Boolean)
  let out = bits.join(' ').replace(/,$/, '.')
  if (p.doi) out += ` doi: ${p.doi}.`
  else if (p.arxiv_id) out += ` arXiv: ${p.arxiv_id}.`
  return out
}

function vancouver(p: Paper): string {
  const names = p.authors.map((a) => splitName(a.name)).map((n) => `${n.family} ${n.given.map((g) => initial(g).replace(/[.-]/g, '')).join('')}`.trim())
  const authors = names.length > 6 ? `${names.slice(0, 6).join(', ')}, et al` : names.join(', ')
  const parts = [authors && end(authors), end(p.title), p.venue && end(p.venue), p.year && `${p.year}.`].filter(Boolean)
  let out = parts.join(' ')
  if (p.doi) out += ` doi:${p.doi}`
  if (p.pubmed_id) out += ` PMID: ${p.pubmed_id}`
  return out.trim()
}

const bibEscape = (s: string) => s.replace(/([&%$#_{}])/g, '\\$1')

export function bibKey(p: Paper): string {
  const family = p.authors[0] ? splitName(p.authors[0].name).family : 'anon'
  const word = p.title.split(/\s+/).find((w) => w.replace(/\W/g, '').length > 3) ?? 'paper'
  return `${family}${p.year ?? ''}${word}`.normalize('NFD').replace(/[^A-Za-z0-9]/g, '').toLowerCase()
}

function bibtex(p: Paper): string {
  const type = p.arxiv_id && !p.venue ? 'misc' : 'article'
  const fields: [string, string | null | undefined][] = [
    ['title', `{${bibEscape(p.title)}}`],
    ['author', p.authors.length ? p.authors.map((a) => { const n = splitName(a.name); return [n.family, n.given.join(' ')].filter(Boolean).join(', ') }).map(bibEscape).join(' and ') : null],
    ['journal', p.venue ? bibEscape(p.venue) : null],
    ['year', p.year ? String(p.year) : null],
    ['doi', p.doi],
    ['eprint', p.arxiv_id],
    ['archivePrefix', p.arxiv_id ? 'arXiv' : null],
    ['pmid', p.pubmed_id],
    ['url', link(p)],
  ]
  const body = fields.filter(([, v]) => v).map(([k, v]) => `  ${k} = {${v}}`).join(',\n')
  return `@${type}{${bibKey(p)},\n${body}\n}`
}

export function formatCitation(p: Paper, style: CitationStyle): string {
  switch (style) {
    case 'apa':
      return apa(p)
    case 'ieee':
      return ieee(p)
    case 'vancouver':
      return vancouver(p)
    case 'bibtex':
      return bibtex(p)
  }
}

/** Several papers in one style: numbered for IEEE and Vancouver, sorted for APA. */
export function formatCitations(papers: Paper[], style: CitationStyle): string {
  if (style === 'bibtex') return papers.map(bibtex).join('\n\n')
  if (style === 'apa') return papers.map(apa).sort((a, b) => a.localeCompare(b)).join('\n\n')
  return papers.map((p, i) => `[${i + 1}] ${formatCitation(p, style)}`).join('\n')
}

export function downloadText(text: string, filename: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
