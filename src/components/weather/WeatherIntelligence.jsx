import { AlertTriangle, Activity, CloudRain, Thermometer, Wind } from 'lucide-react'
import DataFreshness from './DataFreshness'
import { formatLocalTime } from '../../utils/dateFormatting'
import { formatWindSpeed } from '../../utils/measurementFormatting'
import { formatTemperatureDelta } from '../../utils/temperature'
import { analyzeForecast, buildWeatherSummary } from '../../utils/weatherIntelligence'

const AQI_LABELS = ['Good', 'Fair', 'Moderate', 'Poor', 'Very poor']

export default function WeatherIntelligence({
  weather, forecast, airQuality, uvIndex, unit, windUnit, currentError, forecastError,
}) {
  const analysis = analyzeForecast(forecast?.entries ?? [], forecast?.timezoneOffset ?? weather.timezoneOffset, weather.timestamp, forecast?.timezoneName ?? weather.timezoneName)
  const summary = buildWeatherSummary({ weather, forecast, airQuality, uvIndex, unit, now: weather.timestamp })
  const temperatureChange = analysis.temperatureChange
  const temperatureChangeLabel = formatTemperatureDelta(temperatureChange, unit)
  const rain = analysis.precipitation
  const precipitationLabel = rain
    ? `${typeof rain.precipitationProbability === 'number' ? `${Math.round(rain.precipitationProbability * 100)}% chance` : 'Precipitation expected'}${typeof rain.rainVolumeMm === 'number' ? ` · ${rain.rainVolumeMm.toFixed(1)} mm rain` : ''}${typeof rain.snowVolumeMm === 'number' ? ` · ${rain.snowVolumeMm.toFixed(1)} mm snow` : ''}`
    : analysis.precipitationDataAvailable ? 'No measurable precipitation in the available forecast' : 'Unavailable'
  const finalForecast = analysis.next24Hours.at(-1)
  const windLabel = finalForecast && typeof finalForecast.windSpeed === 'number'
    ? `${formatWindSpeed(finalForecast.windSpeed, windUnit)}${typeof analysis.windChange === 'number' ? ` · ${analysis.windChange > 0 ? 'up' : 'down'} ${formatWindSpeed(Math.abs(analysis.windChange), windUnit)}` : ''}`
    : 'Unavailable'
  const airLabel = typeof airQuality?.index === 'number'
    ? `${AQI_LABELS[airQuality.index - 1] ?? 'Unavailable'} · ${airQuality.index}/5`
    : 'Unavailable'
  const uvLabel = typeof uvIndex?.value === 'number' ? uvIndex.value.toFixed(1) : 'Unavailable'

  return (
    <section className="space-y-4" aria-labelledby="intelligence-heading">
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--accent)]">Weather intelligence</p>
          <h2 id="intelligence-heading" className="mt-1 text-xl font-bold">What is changing</h2>
        </div>
        <p className="text-xs muted">Rule-based summary of provider observations and forecasts</p>
      </header>

      <div className="weather-card rounded-[22px] p-4 sm:p-5">
        <h3 className="text-sm font-bold">Today at a glance</h3>
        <ul className="mt-2 space-y-1.5 text-sm leading-5">
          {summary.map((line) => <li key={line}>{line}</li>)}
        </ul>
        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          <Insight icon={Thermometer} label="24-hour temperature" value={temperatureChangeLabel} />
          <Insight icon={CloudRain} label="Precipitation outlook" value={precipitationLabel} />
          <Insight icon={Wind} label="Forecast wind" value={windLabel} />
          <Insight icon={Activity} label="Current air quality" value={airLabel} />
          <Insight icon={Activity} label="Current UV index" value={uvLabel} />
        </div>
        {rain && <p className="mt-3 text-xs muted">First notable precipitation period: {formatLocalTime(rain.timestamp, forecast.timezoneOffset, forecast.timezoneName)} local time.</p>}
        {analysis.significantDayChanges.length > 0 && (
          <div className="mt-3 flex items-start gap-2 rounded-xl bg-[var(--surface-soft)] p-3 text-xs">
            <Thermometer size={15} className="mt-0.5 shrink-0 text-[var(--accent)]" />
            <p>
              Notable day-to-day temperature changes in the available forecast:{' '}
              {analysis.significantDayChanges.map((change) => `${change.meanTemperatureChange > 0 ? 'warmer' : 'cooler'} on ${change.dateKey}`).join('; ')}.
            </p>
          </div>
        )}
        <p className="mt-3 flex items-start gap-2 text-[11px] leading-4 muted">
          <AlertTriangle size={14} className="mt-0.5 shrink-0" />
          Official alerts are unavailable for this account; these calculations are not severe-weather warnings.
        </p>
        <div className="mt-3 grid gap-1 border-t border-[var(--border)] pt-3 sm:grid-cols-2">
          <DataFreshness label="Current conditions" data={weather} error={currentError} />
          <DataFreshness label="Five-day forecast" data={forecast} error={forecastError} staleAfterMinutes={60} />
        </div>
      </div>
    </section>
  )
}

function Insight({ icon: Icon, label, value }) {
  return (
    <div className="min-w-0 rounded-xl bg-[var(--surface-soft)] p-3">
      <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide muted">
        <Icon size={13} className="shrink-0" /> {label}
      </p>
      <p className="mt-1 text-xs font-bold leading-4">{value}</p>
    </div>
  )
}
