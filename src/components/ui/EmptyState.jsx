import { CloudSun } from 'lucide-react'

export default function EmptyState({ onDefault }) {
  return (
    <div className="surface relative overflow-hidden rounded-[28px] px-6 py-14 text-center sm:py-20">
      <div className="pointer-events-none absolute -right-14 -top-20 h-60 w-60 rounded-full bg-[var(--accent-soft)] opacity-70 blur-3xl" />
      <div className="relative">
      <span className="mx-auto grid h-16 w-16 place-items-center rounded-[22px] bg-[var(--accent-soft)] text-[var(--accent)]">
        <CloudSun size={34} strokeWidth={1.5} />
      </span>
      <h2 className="mt-5 text-xl font-bold">A little sunshine starts with a search</h2>
      <p className="mx-auto mt-2 max-w-md text-sm muted">Enter an international city name to see its current weather and five-day forecast.</p>
      <button type="button" onClick={onDefault} className="mt-5 min-h-11 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-blue-900/10 hover:brightness-110">Explore London</button>
      </div>
    </div>
  )
}
