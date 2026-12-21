import { formatLocalTime } from '../../utils/dateFormatting'
import { formatTemperature } from '../../utils/temperature'
import { formatWindSpeed } from '../../utils/measurementFormatting'

export default function HourlyForecast({ forecast, unit, windUnit, current }) {
  if (!forecast?.entries?.length) return null

  const entries = [
    {
      timestamp: current.timestamp,
      temperature: current.temperature,
      condition: current.condition,
      description: current.description,
      icon: current.icon,
      windSpeed: current.windSpeed,
      isCurrent: true,
    },
    ...forecast.entries
      .filter((entry) => entry.timestamp > current.timestamp && entry.timestamp <= current.timestamp + 24 * 60 * 60)
      .slice(0, 8),
  ]

  if (!entries.length) return null

  return (
    <section aria-label="Hourly forecast">
      <div className="mb-3 flex items-end justify-between px-1">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/70">Coming up</p>
          <h2 className="mt-1 text-base font-semibold text-white">Hourly forecast</h2>
        </div>
        <span className="text-xs text-white/70">3-hour intervals</span>
      </div>
      <div className="flex snap-x gap-2.5 overflow-x-auto px-1 pb-2">
        {entries.map((entry, index) => (
          <article key={entry.timestamp} className={`flex w-[78px] shrink-0 snap-start flex-col items-center rounded-[20px] border px-2 py-3 text-white backdrop-blur-md ${
            index === 0 ? 'border-white/45 bg-white/25 shadow-lg shadow-slate-900/10' : 'border-white/20 bg-slate-950/10'
          }`}>
            <span className="text-[10px] font-medium text-white/80">
              {entry.isCurrent ? 'Now' : formatLocalTime(entry.timestamp, forecast.timezoneOffset, forecast.timezoneName)}
            </span>
            {entry.icon ? (
              <img src={`https://openweathermap.org/img/wn/${entry.icon}.png`} alt={entry.description} className="my-1 h-9 w-9 object-contain" />
            ) : <span className="my-1 h-9" />}
            <span className="text-sm font-bold">{formatTemperature(entry.temperature, unit)}</span>
            {typeof entry.precipitationProbability === 'number' && entry.precipitationProbability > 0 && (
              <span className="mt-1 text-[9px] text-sky-100">{Math.round(entry.precipitationProbability * 100)}% rain</span>
            )}
            {typeof entry.rainVolumeMm === 'number' && entry.rainVolumeMm > 0 && (
              <span className="mt-1 text-[9px] text-white/70">{entry.rainVolumeMm.toFixed(1)} mm</span>
            )}
            {typeof entry.snowVolumeMm === 'number' && entry.snowVolumeMm > 0 && (
              <span className="mt-1 text-[9px] text-white/70">{entry.snowVolumeMm.toFixed(1)} mm snow</span>
            )}
            {typeof entry.windSpeed === 'number' && <span className="mt-1 text-[9px] text-white/70">{formatWindSpeed(entry.windSpeed, windUnit)}</span>}
            <span className="mt-1 max-w-full truncate text-[9px] capitalize text-white/70">{entry.description}</span>
          </article>
        ))}
      </div>
    </section>
  )
}
