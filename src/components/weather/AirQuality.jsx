import { Activity, RefreshCw } from 'lucide-react'
import { formatLocalTime } from '../../utils/dateFormatting'
import DataFreshness from './DataFreshness'

const AQI_CATEGORIES = {
  1: { label: 'Good', advice: 'Air quality is good. Enjoy your usual outdoor activities.', color: '#34a978' },
  2: { label: 'Fair', advice: 'Air quality is acceptable; unusually sensitive people may wish to take it easy outdoors.', color: '#8cae56' },
  3: { label: 'Moderate', advice: 'Sensitive groups may want to reduce prolonged or strenuous outdoor activity.', color: '#d8a43a' },
  4: { label: 'Poor', advice: 'Consider reducing prolonged outdoor exertion, especially if you are sensitive to air pollution.', color: '#dc7947' },
  5: { label: 'Very Poor', advice: 'Consider limiting strenuous outdoor activity and following local public-health guidance.', color: '#c95d67' },
}

const POLLUTANT_LABELS = [
  ['pm2_5', 'PM2.5'],
  ['pm10', 'PM10'],
  ['no2', 'NO₂'],
  ['o3', 'O₃'],
  ['so2', 'SO₂'],
  ['co', 'CO'],
]

export default function AirQuality({ data, error, loading, timezoneOffset, timezoneName, onRetry }) {
  const category = data ? AQI_CATEGORIES[data.index] : null

  return (
    <section className="order-5">
      <div className="mb-4 flex items-end justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--accent)]">Environment</p>
          <h2 className="mt-1 text-xl font-bold">Air quality</h2>
        </div>
        {data?.timestamp && <span className="text-xs muted">Observed {formatLocalTime(data.timestamp, timezoneOffset, timezoneName)}</span>}
      </div>

      {data && category ? (
        <div className="weather-card rounded-[22px] p-4 sm:p-5">
          <div className="flex flex-wrap items-center gap-4">
            <div className="grid h-[76px] w-[76px] shrink-0 place-items-center rounded-full border-[6px] text-xl font-bold"
              style={{ borderColor: category.color, color: category.color }}>
              {data.index}<span className="sr-only"> out of 5</span>
            </div>
            <div className="min-w-[155px] flex-1">
              <p className="text-lg font-bold">{category.label}</p>
              <p className="mt-1 max-w-2xl text-sm leading-5 muted">{category.advice}</p>
            </div>
            <div className="flex items-center gap-2 text-xs muted"><Activity size={16} /> OpenWeatherMap AQI</div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {POLLUTANT_LABELS.map(([key, label]) => (
              <div key={key} className="rounded-xl bg-[var(--surface-soft)] px-3 py-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wide muted">{label}</p>
                <p className="mt-1 text-sm font-bold">
                  {typeof data.pollutants[key] === 'number' ? `${data.pollutants[key].toFixed(1)} µg/m³` : 'Unavailable'}
                </p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[11px] leading-4 muted">
            AQI categories follow OpenWeatherMap&apos;s scale; concentrations are provider-reported and are not medical advice.
          </p>
          <div className="mt-2 border-t border-[var(--border)] pt-2">
            <DataFreshness label="Air quality" data={data} error={error} />
          </div>
        </div>
      ) : (
        <div className="weather-card flex flex-wrap items-center justify-between gap-3 rounded-[20px] p-4">
          <p className="text-sm muted">
            {loading ? 'Loading air quality…' : error || 'Air quality data is unavailable for this location.'}
          </p>
          {!loading && <button type="button" onClick={onRetry} aria-label="Retry air quality"
            className="grid h-10 w-10 place-items-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
            <RefreshCw size={16} />
          </button>}
        </div>
      )}
    </section>
  )
}
