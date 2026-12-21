import { Sun, RefreshCw } from 'lucide-react'
import { formatLocalTime } from '../../utils/dateFormatting'
import DataFreshness from './DataFreshness'

function getUvCategory(value) {
  if (value < 3) return { label: 'Low', advice: 'Sun protection is usually not needed for typical outdoor activities.', color: '#41a77a' }
  if (value < 6) return { label: 'Moderate', advice: 'Seek shade around midday and consider protective clothing and sunscreen.', color: '#c5a632' }
  if (value < 8) return { label: 'High', advice: 'Reduce midday sun exposure and use shade, clothing, and sunscreen.', color: '#dc863e' }
  if (value < 11) return { label: 'Very high', advice: 'Take extra care outdoors; use shade and sun-protective clothing.', color: '#d95855' }
  return { label: 'Extreme', advice: 'Limit direct midday sun and use multiple forms of sun protection.', color: '#9a4f9a' }
}

export default function UvIndex({ data, error, loading, timezoneOffset = 0, timezoneName, onRetry }) {
  const category = data ? getUvCategory(data.value) : null
  const position = data ? Math.min((data.value / 11) * 100, 100) : 0

  return (
    <section className="weather-card rounded-[22px] p-4 sm:p-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--accent)]">Sun exposure</p>
          <h2 className="mt-1 text-lg font-bold">UV index</h2>
        </div>
        <Sun className="text-[var(--accent)]" size={20} />
      </div>

      {data && category ? (
        <>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-4xl font-semibold">{data.value.toFixed(1)}</span>
            <span className="font-semibold" style={{ color: category.color }}>{category.label}</span>
          </div>
          <div role="meter" aria-label="UV index" aria-valuemin="0" aria-valuemax="11" aria-valuenow={data.value}
            className="relative mt-3 h-2.5 rounded-full bg-[linear-gradient(90deg,#41a77a_0%,#c5a632_27%,#dc863e_48%,#d95855_68%,#9a4f9a_100%)]">
            <span className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-slate-900 shadow"
              style={{ left: `${position}%` }} />
          </div>
          <p className="mt-3 text-sm leading-5 muted">{category.advice}</p>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] muted">
            <span>Current reading · OpenWeatherMap UV Index</span>
            <span>Daily maximum: unavailable</span>
          </div>
          <p className="mt-2 text-[10px] muted">General guidance only; UV exposure varies with location and conditions.</p>
          <div className="mt-2 border-t border-[var(--border)] pt-2">
            <DataFreshness label="UV reading" data={data} error={error} />
          </div>
        </>
      ) : (
        <div className="mt-4 flex items-center justify-between gap-3">
          <p className="text-sm muted">{loading ? 'Loading UV data…' : error || 'UV data is unavailable for this location.'}</p>
          {!loading && <button type="button" onClick={onRetry} aria-label="Retry UV index"
            className="grid h-10 w-10 place-items-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
            <RefreshCw size={16} />
          </button>}
        </div>
      )}
      {data?.timestamp && <p className="mt-2 text-right text-[10px] muted">{formatLocalTime(data.timestamp, timezoneOffset, timezoneName)}</p>}
    </section>
  )
}
