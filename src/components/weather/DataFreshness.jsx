import { useEffect, useState } from 'react'

function formatRetrievedAt(timestamp) {
  if (typeof timestamp !== 'number' || !Number.isFinite(timestamp)) return 'time unavailable'
  return new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date(timestamp))
}

export default function DataFreshness({ label, data, error, staleAfterMinutes = 30, className = '' }) {
  const [clock, setClock] = useState(null)
  useEffect(() => {
    const timer = window.setInterval(() => setClock(Date.now()), 60_000)
    return () => window.clearInterval(timer)
  }, [])

  if (!data) {
    return (
      <p className={`text-[10px] muted ${className}`}>
        {label} · OpenWeatherMap · {error ? 'Unavailable' : 'Not available'}
      </p>
    )
  }

  const fetchedAt = data.fetchedAt
  const ageMinutes = typeof fetchedAt !== 'number'
    ? Infinity
    : typeof clock === 'number' ? (clock - fetchedAt) / 60000 : 0
  const state = error ? 'Refresh failed; showing last successful data'
    : ageMinutes > staleAfterMinutes ? 'Stale'
      : data.isCached ? 'Cached'
        : 'Live'

  return (
    <p className={`text-[10px] muted ${className}`} aria-label={`${label} data ${state.toLowerCase()}, OpenWeatherMap`}>
      {label} · OpenWeatherMap · {state} · last successful fetch {formatRetrievedAt(fetchedAt)}
    </p>
  )
}
