import ForecastCard from './ForecastCard'
import { groupForecastByDay } from '../../utils/weatherHelpers'
import DataFreshness from './DataFreshness'

export default function Forecast({ forecast, unit, windUnit, loading, error, onRetry }) {
  if (loading) return <ForecastLoading />
  if (error) return (
    <section>
      <h2 className="mb-3 text-lg font-bold">5-Day Forecast</h2>
      <div className="weather-card rounded-[20px] p-5 text-sm">
        <p className="muted">{error}</p>
        <button type="button" onClick={onRetry} className="mt-3 min-h-10 rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-bold text-white hover:brightness-110">Retry forecast</button>
      </div>
    </section>
  )
  if (!forecast) return null
  const days = groupForecastByDay(forecast.entries, forecast.timezoneOffset, forecast.timezoneName)
  return (
    <section className="forecast-sheet order-3 -mx-4 mt-1 rounded-t-[32px] px-4 pb-8 pt-5 shadow-[0_-16px_40px_rgba(16,35,60,0.12)] md:order-4 md:mx-0 md:mt-0 md:rounded-[24px] md:border md:border-[var(--border)] md:px-5 md:pt-5">
      <div className="forecast-handle mx-auto mb-4 h-1 w-10 rounded-full bg-slate-300 md:hidden" />
      <div className="forecast-heading mb-4 flex items-end justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--accent)]">Plan ahead</p>
          <h2 className="mt-1 text-xl font-bold">5-Day Forecast</h2>
        </div>
        {days.some((day) => day.entryCount < 8) && <span className="text-xs muted">Partial forecast period</span>}
      </div>
      <div className="forecast-list grid grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-5">
        {days.map((day, index) => <ForecastCard key={day.dateKey} day={day} unit={unit} windUnit={windUnit} featured={index === 0} />)}
      </div>
      <div className="mt-3"><DataFreshness label="Five-day forecast" data={forecast} staleAfterMinutes={60} /></div>
    </section>
  )
}

function ForecastLoading() {
  return (
    <section>
      <h2 className="mb-3 text-lg font-bold">5-Day Forecast</h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-5">
        {Array.from({ length: 5 }).map((_, index) => <div key={index} className="skeleton h-32 rounded-2xl" />)}
      </div>
    </section>
  )
}
