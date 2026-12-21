import { useState } from 'react'
import { CalendarDays, History, TrendingDown, TrendingUp } from 'lucide-react'
import { formatForecastDate, formatLocalTime } from '../../utils/dateFormatting'
import { formatTemperature, formatTemperatureDelta } from '../../utils/temperature'
import { formatWindSpeed } from '../../utils/measurementFormatting'
import { getLocalParts, getWindDirectionLabel, groupForecastByDay } from '../../utils/weatherHelpers'
import { getNext24HourEntries } from '../../utils/weatherIntelligence'
import DataFreshness from './DataFreshness'

const WIDTH = 720
const HEIGHT = 260
const PLOT = { left: 52, right: 18, top: 24, bottom: 52 }
const SERIES_COLORS = ['#1672d4', '#e29535', '#287e74']

export default function ForecastAnalytics({ forecast, weather, unit, windUnit, uvIndex, loading, error, onRetry }) {
  const [temperatureView, setTemperatureView] = useState('hourly')
  const [selectedDate, setSelectedDate] = useState('')

  if (loading) return <ForecastAnalyticsLoading />
  if (error || !forecast?.entries?.length) {
    return (
      <section className="weather-card rounded-[22px] p-5">
        <h2 className="text-xl font-bold">Forecast analysis</h2>
        <p className="mt-2 text-sm muted">{error || 'Forecast data is unavailable for this location.'}</p>
        {onRetry && <button type="button" onClick={onRetry} className="mt-3 min-h-10 rounded-xl bg-[var(--accent)] px-4 text-sm font-bold text-white">Retry forecast</button>}
      </section>
    )
  }

  const days = groupForecastByDay(forecast.entries, forecast.timezoneOffset, forecast.timezoneName)
  const todayKey = getLocalParts(weather.timestamp, weather.timezoneOffset, weather.timezoneName).dateKey
  const activeDate = days.some((day) => day.dateKey === selectedDate) ? selectedDate : days[0]?.dateKey
  const selected = days.find((day) => day.dateKey === activeDate)
  const isToday = activeDate === todayKey
  const dayEntries = forecast.entries.filter((entry) => getLocalParts(entry.timestamp, forecast.timezoneOffset, forecast.timezoneName).dateKey === activeDate)
  const hourlyPoints = getNext24HourEntries(forecast.entries, weather.timestamp)
    .map((entry) => ({ ...entry, label: formatLocalTime(entry.timestamp, forecast.timezoneOffset, forecast.timezoneName) }))
  const dailyPoints = days.map((day) => ({
    ...day,
    timestamp: Date.parse(`${day.dateKey}T12:00:00Z`) / 1000 - forecast.timezoneOffset,
    label: formatForecastDate(day.dateKey).day,
  }))

  return (
    <div className="space-y-5">
      <section className="weather-card rounded-[22px] p-4 sm:p-5" aria-labelledby="temperature-chart-heading">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--accent)]">Temperature trends</p>
            <h2 id="temperature-chart-heading" className="mt-1 text-lg font-bold">Temperature & feels like</h2>
            <p className="mt-1 text-xs muted">Temperature values in °{unit}; hourly view covers the next 24 hours.</p>
          </div>
          <div role="group" aria-label="Temperature chart period" className="flex gap-1 rounded-xl bg-[var(--surface-soft)] p-1">
            {['hourly', 'daily'].map((view) => (
              <button key={view} type="button" aria-pressed={temperatureView === view} onClick={() => setTemperatureView(view)}
                className={`min-h-9 rounded-lg px-3 text-xs font-bold capitalize ${temperatureView === view ? 'bg-[var(--surface)] text-[var(--accent)] shadow-sm' : 'muted'}`}>
                {view}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs">
          {(temperatureView === 'hourly'
            ? [{ label: 'Temperature', color: SERIES_COLORS[0] }, { label: 'Feels like', color: SERIES_COLORS[1] }]
            : [{ label: 'Daily low', color: SERIES_COLORS[1] }, { label: 'Daily high', color: SERIES_COLORS[0] }]
          ).map((series) => <Legend key={series.label} {...series} />)}
        </div>
        <div className="mt-2 overflow-x-auto">
          <TemperatureChart
            data={temperatureView === 'hourly' ? hourlyPoints : dailyPoints}
            daily={temperatureView === 'daily'}
            unit={unit}
            timezoneOffset={forecast.timezoneOffset}
            timezoneName={forecast.timezoneName}
          />
        </div>
        <DataFreshness label="Forecast chart" data={forecast} staleAfterMinutes={60} />
      </section>

      <PrecipitationChart data={forecast.entries} timezoneOffset={forecast.timezoneOffset} timezoneName={forecast.timezoneName} />

      <section className="weather-card rounded-[22px] p-4 sm:p-5" aria-labelledby="calendar-heading">
        <div className="mb-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--accent)]">Near-term forecast</p>
          <h2 id="calendar-heading" className="mt-1 text-lg font-bold">Weather calendar</h2>
          <p className="mt-1 text-xs muted">Available forecast dates only · OpenWeatherMap 5-day / 3-hour forecast</p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {days.map((day) => {
            const date = formatForecastDate(day.dateKey)
            const active = day.dateKey === activeDate
            return (
              <button key={day.dateKey} type="button" aria-pressed={active} onClick={() => setSelectedDate(day.dateKey)}
                className={`rounded-2xl border p-3 text-left transition-colors ${active ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : 'border-[var(--border)] bg-[var(--surface)]'}`}>
                <span className="block text-xs font-bold">{date.day}, {date.date}</span>
                <span className="mt-2 flex items-center gap-1">
                  {day.icon && <img src={`https://openweathermap.org/img/wn/${day.icon}.png`} alt="" className="h-9 w-9" />}
                  <span className="text-xs font-semibold">{formatTemperature(day.maxTemp, unit)} / {formatTemperature(day.minTemp, unit)}</span>
                </span>
                <span className="mt-1 block text-[10px] capitalize muted">{day.description}</span>
                {typeof day.precipitationProbability === 'number' && <span className="mt-1 block text-[10px] muted">{Math.round(day.precipitationProbability * 100)}% precipitation chance</span>}
              </button>
            )
          })}
        </div>
        {selected && (
          <DailyReport
            day={selected}
            entries={dayEntries}
            dateKey={activeDate}
            unit={unit}
            windUnit={windUnit}
            isToday={isToday}
            weather={weather}
            uvIndex={uvIndex}
            timezoneOffset={forecast.timezoneOffset}
            timezoneName={forecast.timezoneName}
          />
        )}
      </section>

      <WeatherPatternAnalysis forecast={forecast} days={days} weather={weather} unit={unit} />
      <section className="rounded-[22px] border border-[var(--border)] bg-[var(--surface)]/75 p-4" aria-labelledby="history-heading">
        <div className="flex items-start gap-3">
          <History className="mt-0.5 shrink-0 text-[var(--accent)]" size={18} />
          <div>
            <h2 id="history-heading" className="font-bold">Historical weather</h2>
            <p className="mt-1 text-sm leading-5 muted">Historical observations are unavailable from the current configured endpoints. This dashboard does not estimate past weather from current conditions or forecast data.</p>
          </div>
        </div>
      </section>
    </div>
  )
}

function TemperatureChart({ data, daily, unit, timezoneOffset, timezoneName }) {
  const series = daily
    ? [{ key: 'minTemp', label: 'Daily low', color: SERIES_COLORS[1] }, { key: 'maxTemp', label: 'Daily high', color: SERIES_COLORS[0] }]
    : [{ key: 'temperature', label: 'Temperature', color: SERIES_COLORS[0] }, { key: 'feelsLike', label: 'Feels like', color: SERIES_COLORS[1] }]
  const values = data.flatMap((point) => series.map(({ key }) => point[key]).filter(isFiniteNumber))
  if (!values.length) return <p className="py-12 text-center text-sm muted">Temperature readings are unavailable for this period.</p>

  const min = Math.min(...values)
  const max = Math.max(...values)
  const padding = Math.max((max - min) * 0.18, 1)
  const low = min - padding
  const high = max + padding
  const x = (index) => PLOT.left + index * (WIDTH - PLOT.left - PLOT.right) / Math.max(data.length - 1, 1)
  const y = (value) => PLOT.top + (high - value) * (HEIGHT - PLOT.top - PLOT.bottom) / (high - low)
  const labelStep = Math.max(1, Math.ceil(data.length / 7))
  const titleId = `temp-chart-${daily ? 'daily' : 'hourly'}`

  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="min-w-[560px] w-full" role="img" aria-labelledby={`${titleId}-title ${titleId}-description`}>
      <title id={`${titleId}-title`}>{daily ? 'Daily temperature range' : 'Hourly temperature trend'}</title>
      <desc id={`${titleId}-description`}>{daily ? 'Provider forecast daily minimum and maximum temperatures.' : 'Provider forecast temperature and feels-like values for the next 24 hours.'} Missing readings are omitted.</desc>
      {Array.from({ length: 5 }, (_, index) => {
        const value = high - index * (high - low) / 4
        const yy = y(value)
        return <g key={index}><line x1={PLOT.left} x2={WIDTH - PLOT.right} y1={yy} y2={yy} stroke="var(--border)" strokeDasharray="3 5" /><text x={PLOT.left - 8} y={yy + 4} textAnchor="end" className="chart-label">{formatTemperature(value, unit)}</text></g>
      })}
      {series.map((item) => (
        <g key={item.key}>
          <path d={createLinePath(data, item.key, x, y)} fill="none" stroke={item.color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          {data.map((point, index) => isFiniteNumber(point[item.key]) && (
            <circle key={`${item.key}-${point.timestamp ?? point.dateKey}`} cx={x(index)} cy={y(point[item.key])} r="4" fill={item.color}>
              <title>{`${point.label ?? formatLocalTime(point.timestamp, timezoneOffset, timezoneName)} · ${item.label}: ${formatTemperature(point[item.key], unit)}${unit}`}</title>
            </circle>
          ))}
        </g>
      ))}
      {data.map((point, index) => index % labelStep === 0 && (
        <text key={point.timestamp ?? point.dateKey} x={x(index)} y={HEIGHT - 18} textAnchor="middle" className="chart-label">
          {point.label ?? formatLocalTime(point.timestamp, timezoneOffset, timezoneName)}
        </text>
      ))}
    </svg>
  )
}

function PrecipitationChart({ data, timezoneOffset, timezoneName }) {
  const entries = data.filter((entry) => isFiniteNumber(entry.precipitationProbability)
    || isFiniteNumber(entry.rainVolumeMm) || isFiniteNumber(entry.snowVolumeMm))
  if (!entries.length) {
    return <section className="weather-card rounded-[22px] p-5"><h2 className="font-bold">Precipitation outlook</h2><p className="mt-2 text-sm muted">Probability and precipitation amounts are unavailable in this forecast.</p></section>
  }

  const labelStep = Math.max(1, Math.ceil(entries.length / 7))
  const graphWidth = WIDTH - PLOT.left - PLOT.right
  const step = graphWidth / entries.length
  const amountValues = entries.flatMap((entry) => [entry.rainVolumeMm, entry.snowVolumeMm]).filter(isFiniteNumber)
  const maxAmount = Math.max(0.1, ...amountValues)
  const probabilityPath = entries.map((entry, index) => {
    if (!isFiniteNumber(entry.precipitationProbability)) return ''
    const x = PLOT.left + index * step + step / 2
    const y = 24 + (1 - entry.precipitationProbability) * 90
    return `${index === 0 || !isFiniteNumber(entries[index - 1]?.precipitationProbability) ? 'M' : 'L'} ${x} ${y}`
  }).filter(Boolean).join(' ')
  const titleId = 'precip-chart'

  return (
    <section className="weather-card rounded-[22px] p-4 sm:p-5" aria-labelledby={`${titleId}-heading`}>
      <div className="mb-3">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--accent)]">Forecast precipitation</p>
        <h2 id={`${titleId}-heading`} className="mt-1 text-lg font-bold">Chance and expected amount</h2>
        <p className="mt-1 text-xs muted">Separate scales: probability (%) and provider forecast amounts (mm per 3-hour interval).</p>
      </div>
      <div className="mb-2 flex flex-wrap gap-4 text-xs">
        <Legend label="Probability" color="#7b52c7" />
        <Legend label="Rain (mm)" color="#258bd0" />
        <Legend label="Snow (mm)" color="#5a9fac" />
      </div>
      <div className="overflow-x-auto">
        <svg viewBox={`0 0 ${WIDTH} 190`} className="min-w-[560px] w-full" role="img" aria-labelledby={`${titleId}-title ${titleId}-desc`}>
          <title id={`${titleId}-title`}>Forecast precipitation probability and amounts</title>
          <desc id={`${titleId}-desc`}>Purple line is probability from zero to one hundred percent. Blue and teal bars show rain and snow amounts in millimetres for each three-hour interval.</desc>
          {[0, 25, 50, 75, 100].map((value) => {
            const y = 24 + (1 - value / 100) * 90
            return <g key={value}><line x1={PLOT.left} x2={WIDTH - PLOT.right} y1={y} y2={y} stroke="var(--border)" strokeDasharray="3 5" /><text x={PLOT.left - 8} y={y + 4} textAnchor="end" className="chart-label">{value}%</text></g>
          })}
          {entries.map((entry, index) => {
            const center = PLOT.left + index * step + step / 2
            const barWidth = Math.max(2, Math.min(7, step * 0.26))
            const rain = isFiniteNumber(entry.rainVolumeMm) ? entry.rainVolumeMm : null
            const snow = isFiniteNumber(entry.snowVolumeMm) ? entry.snowVolumeMm : null
            const rainHeight = rain === null ? 0 : rain / maxAmount * 42
            const snowHeight = snow === null ? 0 : snow / maxAmount * 42
            return (
              <g key={entry.timestamp}>
                {rain !== null && <rect x={center - barWidth - 1} y={174 - rainHeight} width={barWidth} height={rainHeight} fill="#258bd0"><title>{`${formatLocalTime(entry.timestamp, timezoneOffset, timezoneName)} · Rain ${rain.toFixed(1)} mm`}</title></rect>}
                {snow !== null && <rect x={center + 1} y={174 - snowHeight} width={barWidth} height={snowHeight} fill="#5a9fac"><title>{`${formatLocalTime(entry.timestamp, timezoneOffset, timezoneName)} · Snow ${snow.toFixed(1)} mm`}</title></rect>}
                {index % labelStep === 0 && <text x={center} y="187" textAnchor="middle" className="chart-label">{formatLocalTime(entry.timestamp, timezoneOffset, timezoneName)}</text>}
              </g>
            )
          })}
          <path d={probabilityPath} fill="none" stroke="#7b52c7" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          {entries.map((entry, index) => isFiniteNumber(entry.precipitationProbability) && (
            <circle key={`pop-${entry.timestamp}`} cx={PLOT.left + index * step + step / 2} cy={24 + (1 - entry.precipitationProbability) * 90} r="3.5" fill="#7b52c7">
              <title>{`${formatLocalTime(entry.timestamp, timezoneOffset, timezoneName)} · Probability ${Math.round(entry.precipitationProbability * 100)}%`}</title>
            </circle>
          ))}
          <text x={WIDTH - PLOT.right} y="15" textAnchor="end" className="chart-label">{amountValues.length ? `Amount scale: 0–${maxAmount.toFixed(1)} mm` : 'Precipitation amount unavailable'}</text>
        </svg>
      </div>
    </section>
  )
}

function DailyReport({ day, entries, dateKey, unit, windUnit, isToday, weather, uvIndex, timezoneOffset, timezoneName }) {
  const date = formatForecastDate(dateKey)
  const dailyRain = typeof day.totalRainMm === 'number' ? `${day.totalRainMm.toFixed(1)} mm` : 'Unavailable'
  const dailySnow = typeof day.totalSnowMm === 'number' ? `${day.totalSnowMm.toFixed(1)} mm` : 'Unavailable'
  const wind = typeof day.windSpeed === 'number' ? formatWindSpeed(day.windSpeed, windUnit) : 'Unavailable'
  const uv = isToday && typeof uvIndex?.value === 'number' ? `${uvIndex.value.toFixed(1)} · current reading, not daily maximum` : 'Unavailable from this forecast'

  return (
    <article className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4" aria-labelledby="daily-report-heading">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wide text-[var(--accent)]">Selected forecast report</p>
          <h3 id="daily-report-heading" className="mt-1 text-base font-bold">{date.day}, {date.date}</h3>
        </div>
        <p className="text-xs capitalize muted">{day.description || 'Condition unavailable'}</p>
      </div>
      {day.icon && <img src={`https://openweathermap.org/img/wn/${day.icon}@2x.png`} alt={`${day.description} forecast`} className="mt-2 h-14 w-14" />}
      <dl className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
        <ReportMetric label={`Low · °${unit}`} value={formatTemperature(day.minTemp, unit)} />
        <ReportMetric label={`High · °${unit}`} value={formatTemperature(day.maxTemp, unit)} />
        <ReportMetric label="Peak precipitation chance" value={typeof day.precipitationProbability === 'number' ? `${Math.round(day.precipitationProbability * 100)}%` : 'Unavailable'} />
        <ReportMetric label="Average wind" value={wind} />
        <ReportMetric label="Average humidity" value={typeof day.humidity === 'number' ? `${Math.round(day.humidity)}%` : 'Unavailable'} />
        <ReportMetric label="Forecast rain total" value={dailyRain} />
        <ReportMetric label="Forecast snow total" value={dailySnow} />
        <ReportMetric label="UV information" value={uv} />
        <ReportMetric label="Sunrise" value={isToday && weather.sunrise ? formatLocalTime(weather.sunrise, timezoneOffset, timezoneName) : 'Unavailable for this date'} />
        <ReportMetric label="Sunset" value={isToday && weather.sunset ? formatLocalTime(weather.sunset, timezoneOffset, timezoneName) : 'Unavailable for this date'} />
        <ReportMetric label="Wind direction" value={getWindDirectionLabel(day.windDirection)} />
        <ReportMetric label="Forecast intervals" value={`${entries.length} provider readings`} />
      </dl>
      <p className="mt-3 text-[10px] muted">Dates use the location&apos;s IANA timezone and daylight-saving rules. Daily values aggregate only available 3-hour forecast intervals.</p>
    </article>
  )
}

function WeatherPatternAnalysis({ forecast, days, weather, unit }) {
  const changes = []
  let comparableDayPairs = 0
  for (let index = 1; index < days.length; index += 1) {
    const previous = days[index - 1]
    const current = days[index]
    if (!isFiniteNumber(previous.minTemp) || !isFiniteNumber(previous.maxTemp) || !isFiniteNumber(current.minTemp) || !isFiniteNumber(current.maxTemp)) continue
    comparableDayPairs += 1
    const delta = ((current.minTemp + current.maxTemp) - (previous.minTemp + previous.maxTemp)) / 2
    if (Math.abs(delta) >= 5) changes.push({ dateKey: current.dateKey, delta })
  }
  const trend = days.length > 1 && isFiniteNumber(days[0].maxTemp) && isFiniteNumber(days.at(-1).maxTemp)
    ? days.at(-1).maxTemp - days[0].maxTemp
    : null
  const precipPeriods = forecast.entries.filter((entry) =>
    (isFiniteNumber(entry.precipitationProbability) && entry.precipitationProbability >= 0.4)
    || (isFiniteNumber(entry.rainVolumeMm) && entry.rainVolumeMm > 0)
    || (isFiniteNumber(entry.snowVolumeMm) && entry.snowVolumeMm > 0))
  const firstWind = forecast.entries.find((entry) => entry.timestamp >= weather.timestamp && isFiniteNumber(entry.windSpeed))
  const lastWind = [...forecast.entries].reverse().find((entry) => entry.timestamp <= weather.timestamp + 24 * 60 * 60 && isFiniteNumber(entry.windSpeed))
  const windDelta = firstWind && lastWind ? lastWind.windSpeed - firstWind.windSpeed : null
  const hasPrecipitationData = forecast.entries.some((entry) =>
    isFiniteNumber(entry.precipitationProbability) || isFiniteNumber(entry.rainVolumeMm) || isFiniteNumber(entry.snowVolumeMm))

  return (
    <section className="weather-card rounded-[22px] p-4 sm:p-5" aria-labelledby="pattern-analysis-heading">
      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--accent)]">Transparent rules, provider forecast only</p>
      <h2 id="pattern-analysis-heading" className="mt-1 text-lg font-bold">Weather pattern analysis</h2>
      <ul className="mt-3 space-y-2 text-sm">
        <li className="flex gap-2">{trend === null ? <CalendarDays size={16} className="mt-0.5 text-[var(--accent)]" /> : trend >= 0 ? <TrendingUp size={16} className="mt-0.5 text-[var(--accent)]" /> : <TrendingDown size={16} className="mt-0.5 text-[var(--accent)]" />}
          <span>{trend === null ? 'Temperature trend unavailable because forecast values are incomplete.' : `${trend >= 0 ? 'Daily high temperatures trend upward' : 'Daily high temperatures trend downward'} by ${formatTemperatureDelta(Math.abs(trend), unit).replace(/^\+/, '')} across the available forecast days.`}</span>
        </li>
        <li className="flex gap-2"><CalendarDays size={16} className="mt-0.5 text-[var(--accent)]" /><span>{precipPeriods.length ? `${precipPeriods.length} forecast interval${precipPeriods.length === 1 ? '' : 's'} show precipitation probability or an amount.` : hasPrecipitationData ? 'No precipitation is indicated in the available forecast intervals.' : 'Precipitation trend unavailable.'}</span></li>
        <li className="flex gap-2"><CalendarDays size={16} className="mt-0.5 text-[var(--accent)]" /><span>{windDelta === null ? 'Wind trend unavailable for the next 24 hours.' : `Wind speed ${Math.abs(windDelta) < 1 ? 'stays relatively steady' : windDelta > 0 ? 'increases' : 'decreases'} by ${Math.abs(windDelta).toFixed(1)} m/s over the available 24-hour period.`}</span></li>
        <li className="flex gap-2"><CalendarDays size={16} className="mt-0.5 text-[var(--accent)]" /><span>{changes.length ? changes.map((item) => `Temperature range shifts ${item.delta > 0 ? 'higher' : 'lower'} by about ${formatTemperatureDelta(Math.abs(item.delta), unit).replace(/^\+/, '')} on ${item.dateKey}`).join('; ') : comparableDayPairs ? `No day-to-day mean temperature shift of ${formatTemperatureDelta(5, unit).replace(/^\+/, '')} or more appears in the available forecast.` : 'No comparable daily temperature ranges are available for this analysis.'}</span></li>
        <li className="flex gap-2"><History size={16} className="mt-0.5 text-[var(--accent)]" /><span>Air-quality trend unavailable; the configured OpenWeatherMap air-pollution endpoint provides current readings only.</span></li>
      </ul>
      <p className="mt-3 text-[10px] muted">These are descriptive comparisons of forecast values, not independent severe-weather predictions.</p>
    </section>
  )
}

function Legend({ label, color }) {
  return <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />{label}</span>
}

function ReportMetric({ label, value }) {
  return <div className="min-w-0"><dt className="muted">{label}</dt><dd className="mt-1 font-semibold">{value}</dd></div>
}

function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value)
}

function createLinePath(data, key, x, y) {
  let active = false
  return data.map((point, index) => {
    if (!isFiniteNumber(point[key])) {
      active = false
      return ''
    }
    const command = `${active ? 'L' : 'M'} ${x(index)} ${y(point[key])}`
    active = true
    return command
  }).filter(Boolean).join(' ')
}

function ForecastAnalyticsLoading() {
  return <section className="weather-card space-y-3 rounded-[22px] p-5" aria-label="Loading forecast analysis">
    <div className="skeleton h-6 w-48 rounded" />
    <div className="skeleton h-56 rounded-2xl" />
  </section>
}
