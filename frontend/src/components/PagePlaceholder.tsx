interface Props {
  title: string
  description: string
  features?: string
}

/** Placeholder body for pages that are not built yet. */
export function PagePlaceholder({ title, description, features }: Props) {
  return (
    <section className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-semibold text-brand-900">{title}</h1>
      <p className="mt-3 text-gray-600">{description}</p>
      {features && <p className="mt-6 text-sm text-gray-400">Planned: {features}</p>}
    </section>
  )
}
