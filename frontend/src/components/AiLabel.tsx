import { formatFetched } from '../types'

/** The label every piece of AI-generated content carries (CLAUDE.md rule 3). */
export function AiLabel({ model, generatedAt }: { model?: string; generatedAt?: string }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-2 text-xs text-violet-700">
      <span className="rounded-full border border-violet-300 bg-violet-50 px-2 py-0.5 font-semibold tracking-wide uppercase">
        AI-generated
      </span>
      {model && (
        <span className="text-gray-500">
          {model}
          {generatedAt && <>, {formatFetched(generatedAt)}</>}
        </span>
      )}
    </span>
  )
}
