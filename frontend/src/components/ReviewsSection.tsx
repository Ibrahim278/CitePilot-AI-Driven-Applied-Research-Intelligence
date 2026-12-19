import { type FormEvent, useState } from 'react'
import { useAddReview, useAiReview, useReviews } from '../api/hooks'
import { formatFetched, type EvidenceStrength } from '../types'
import { AiLabel } from './AiLabel'
import { Stars } from './Stars'

const EVIDENCE_STYLE: Record<EvidenceStrength, string> = {
  strong: 'bg-emerald-100 text-emerald-800',
  moderate: 'bg-amber-100 text-amber-800',
  weak: 'bg-red-100 text-red-800',
  unclear: 'bg-gray-100 text-gray-700',
}

function HumanReviews({ paperId }: { paperId: string }) {
  const { data } = useReviews(paperId)
  const add = useAddReview(paperId)
  const [rating, setRating] = useState(0)
  const [text, setText] = useState('')
  const [name, setName] = useState('')

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!rating || text.trim().length < 3) return
    add.mutate(
      { rating, text: text.trim(), reviewer: name.trim() || null },
      {
        onSuccess: () => {
          setRating(0)
          setText('')
        },
      },
    )
  }

  return (
    <section aria-label="Human reviews" className="rounded-xl border border-gray-200 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold text-gray-900">Human reviews</h3>
        {data && data.count > 0 && data.average !== null ? (
          <span className="flex items-center gap-2 text-sm text-gray-600">
            <Stars value={data.average} /> {data.average.toFixed(1)} from {data.count}{' '}
            {data.count === 1 ? 'review' : 'reviews'}
          </span>
        ) : (
          <span className="text-sm text-gray-500">No reviews yet</span>
        )}
      </div>

      <ul className="mt-3 space-y-3">
        {data?.reviews.map((r) => (
          <li key={r.id} className="border-t border-gray-100 pt-3 text-sm">
            <div className="flex items-center gap-2">
              <Stars value={r.rating} />
              <span className="text-xs text-gray-500">
                {r.reviewer ?? 'Anonymous'} · {formatFetched(r.created_at)}
              </span>
            </div>
            <p className="mt-1 whitespace-pre-line text-gray-800">{r.text}</p>
          </li>
        ))}
      </ul>

      <form onSubmit={submit} className="mt-4 space-y-2 border-t border-gray-100 pt-3" aria-label="Write a review">
        <div className="flex items-center gap-2 text-sm text-gray-700">
          Your rating <Stars value={rating} onChange={setRating} size="lg" />
        </div>
        <label htmlFor="review-text" className="sr-only">
          Your review
        </label>
        <textarea
          id="review-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={3}
          maxLength={2000}
          placeholder="What was useful, and what was missing?"
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
        />
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="review-name" className="sr-only">
            Your name (optional)
          </label>
          <input
            id="review-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={60}
            placeholder="Name (optional)"
            className="min-w-0 flex-1 rounded-md border border-gray-300 px-3 py-1.5 text-sm"
          />
          <button
            type="submit"
            disabled={!rating || text.trim().length < 3 || add.isPending}
            className="rounded-md bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
          >
            {add.isPending ? 'Posting…' : 'Post review'}
          </button>
        </div>
        {add.isError && <p className="text-sm text-red-600">Could not post: {add.error.message}</p>}
      </form>
    </section>
  )
}

function AiReviewCard({ paperId, hasAbstract }: { paperId: string; hasAbstract: boolean }) {
  const { data, isPending, isError, error } = useAiReview(paperId, hasAbstract)
  const list = (title: string, items: string[]) =>
    items.length > 0 && (
      <div>
        <dt className="text-xs font-semibold tracking-wide text-gray-500 uppercase">{title}</dt>
        <dd>
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm text-gray-800">
            {items.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </dd>
      </div>
    )
  return (
    <section aria-label="AI review" className="rounded-xl border border-violet-200 bg-violet-50/40 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold text-gray-900">AI review</h3>
        <AiLabel model={data?.model} generatedAt={data?.generated_at} />
      </div>
      {!hasAbstract ? (
        <p className="mt-2 text-sm text-gray-600">No abstract is available, so there is nothing to review.</p>
      ) : isPending ? (
        <p className="mt-2 text-sm text-gray-500">Reviewing the abstract…</p>
      ) : isError ? (
        <p className="mt-2 text-sm text-gray-600">{error.message}</p>
      ) : (
        <>
          <p className="mt-3 text-sm">
            <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${EVIDENCE_STYLE[data.evidence]}`}>
              Evidence: {data.evidence}
            </span>{' '}
            <span className="text-gray-700">{data.evidence_reason}</span>
          </p>
          <dl className="mt-3 space-y-3">
            {list('Strengths', data.strengths)}
            {list('Weaknesses', data.weaknesses)}
            {list('Limitations', data.limitations)}
          </dl>
          <p className="mt-3 text-xs text-gray-500">Based on the abstract only, not the full paper.</p>
        </>
      )}
    </section>
  )
}

/** Human reviews and the AI review side by side, kept apart (F16, F17). */
export function ReviewsSection({ paperId, hasAbstract }: { paperId: string; hasAbstract: boolean }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <HumanReviews paperId={paperId} />
      <AiReviewCard paperId={paperId} hasAbstract={hasAbstract} />
    </div>
  )
}
