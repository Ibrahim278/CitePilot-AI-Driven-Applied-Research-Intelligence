import { expect, test } from 'vitest'
import type { Paper } from '../types'
import { formatCitation, formatCitations, splitName } from './formats'

const paper: Paper = {
  id: 'doi:10.1000/bridge',
  title: 'Fibre optic sensors for bridge monitoring',
  authors: [
    { name: 'Ayesha B. Khan', affiliation: null },
    { name: 'Omar Ali', affiliation: null },
    { name: 'Jean-Luc Picard', affiliation: null },
  ],
  year: 2020,
  venue: 'Engineering Structures',
  abstract: null,
  url: null,
  doi: '10.1000/bridge',
  arxiv_id: null,
  pubmed_id: '123',
  disciplines: ['civil'],
  open_access: true,
  sources: ['openalex'],
}

test('splits names in both orders', () => {
  expect(splitName('Ayesha B. Khan')).toEqual({ given: ['Ayesha', 'B.'], family: 'Khan' })
  expect(splitName('Khan, Ayesha')).toEqual({ given: ['Ayesha'], family: 'Khan' })
})

test('formats APA, IEEE, Vancouver and BibTeX from the record only', () => {
  expect(formatCitation(paper, 'apa')).toBe(
    'Khan, A. B., Ali, O., & Picard, J.-L. (2020). Fibre optic sensors for bridge monitoring. Engineering Structures. https://doi.org/10.1000/bridge',
  )
  expect(formatCitation(paper, 'ieee')).toBe(
    'A. B. Khan, O. Ali, and J.-L. Picard, "Fibre optic sensors for bridge monitoring," Engineering Structures, 2020. doi: 10.1000/bridge.',
  )
  expect(formatCitation(paper, 'vancouver')).toBe(
    'Khan AB, Ali O, Picard JL. Fibre optic sensors for bridge monitoring. Engineering Structures. 2020. doi:10.1000/bridge PMID: 123',
  )
  const bib = formatCitation(paper, 'bibtex')
  expect(bib).toContain('@article{khan2020fibre,')
  expect(bib).toContain('author = {Khan, Ayesha B. and Ali, Omar and Picard, Jean-Luc}')
  expect(bib).toContain('doi = {10.1000/bridge}')
})

test('leaves out what the record does not have', () => {
  const bare = { ...paper, authors: [], venue: null, year: null, doi: null, pubmed_id: null }
  expect(formatCitation(bare, 'apa')).toBe('Fibre optic sensors for bridge monitoring. (n.d.).')
  expect(formatCitation(bare, 'bibtex')).not.toContain('year')
  expect(formatCitations([paper, paper], 'ieee').split('\n')[1]).toMatch(/^\[2\] /)
})
