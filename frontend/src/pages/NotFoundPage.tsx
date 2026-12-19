import { Link } from 'react-router'

export default function NotFoundPage() {
  return (
    <section className="px-4 py-16 text-center">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <Link to="/" className="mt-4 inline-block text-brand-700 underline">
        Back to home
      </Link>
    </section>
  )
}
