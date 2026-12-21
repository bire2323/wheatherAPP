import { useRef, useState } from 'react'
import { GitCompareArrows, Plus, X } from 'lucide-react'
import { geocodeCity, getAirQuality, getWeatherByCoordinates, getWeatherForecast } from '../../services/weatherService'
import { formatTemperature, formatTemperatureDelta } from '../../utils/temperature'
import { formatWindSpeed } from '../../utils/measurementFormatting'
import { formatLocalTime } from '../../utils/dateFormatting'
import { getNext24HourEntries } from '../../utils/weatherIntelligence'

function cityId(location) {
  return `${Number(location.lat).toFixed(3)},${Number(location.lon).toFixed(3)}`
}

export default function CityComparison({ unit, windUnit, currentWeather }) {
  const [cities, setCities] = useState([])
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const controllerRef = useRef(null)

  async function addLocation(location) {
    if (cities.some((city) => city.id === cityId(location))) {
      setError('That location is already in the comparison.')
      return
    }
    if (cities.length >= 3) {
      setError('Compare up to three cities at a time.')
      return
    }
    controllerRef.current?.abort()
    const controller = new AbortController()
    controllerRef.current = controller
    setLoading(true)
    setError('')
    try {
      const [current, forecast, airQuality] = await Promise.allSettled([
        getWeatherByCoordinates(location.lat, location.lon, controller.signal),
        getWeatherForecast(location.lat, location.lon, controller.signal),
        getAirQuality(location.lat, location.lon, controller.signal),
      ])
      if (current.status === 'rejected') throw current.reason
      const next24 = forecast.status === 'fulfilled'
        ? getNext24HourEntries(forecast.value.entries, current.value.timestamp)
        : []
      const temperatureChange = next24.length > 1
        && typeof next24[0].temperature === 'number'
        && typeof next24[next24.length - 1].temperature === 'number'
        ? next24[next24.length - 1].temperature - next24[0].temperature
        : null
      const precipitationProbability = next24.reduce((maximum, entry) =>
        typeof entry.precipitationProbability === 'number' ? Math.max(maximum ?? 0, entry.precipitationProbability) : maximum
      , null)
      const rainAmount = sumAvailable(next24.map((entry) => entry.rainVolumeMm))
      const snowAmount = sumAvailable(next24.map((entry) => entry.snowVolumeMm))
      setCities((existing) => [...existing, {
        id: cityId(location),
        current: current.value,
        precipitationProbability,
        rainVolumeMm: rainAmount,
        snowVolumeMm: snowAmount,
        temperatureChange,
        airQuality: airQuality.status === 'fulfilled' ? airQuality.value : null,
      }])
    } catch (caught) {
      if (caught.name !== 'AbortError') setError(caught.message)
    } finally {
      setLoading(false)
    }
  }

  async function submit(event) {
    event.preventDefault()
    const city = query.trim()
    if (!city) {
      setError('Enter a city to compare.')
      return
    }
    setLoading(true)
    setError('')
    try {
      const locations = await geocodeCity(city)
      await addLocation(locations[0])
      setQuery('')
    } catch (caught) {
      setError(caught.message)
      setLoading(false)
    }
  }

  return (
    <section className="mt-7">
      <div className="mb-4">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--accent)]">Side by side</p>
        <h2 className="mt-1 text-xl font-bold">Compare cities</h2>
      </div>
      <form onSubmit={submit} className="flex flex-wrap gap-2">
        <label className="sr-only" htmlFor="compare-city">City to compare</label>
        <input id="compare-city" value={query} onChange={(event) => setQuery(event.target.value)}
          placeholder="Search another city" className="h-11 min-w-[180px] flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm" />
        <button type="submit" disabled={loading} className="flex h-11 items-center gap-2 rounded-xl bg-[var(--accent)] px-4 text-sm font-bold text-white">
          <Plus size={16} /> Add city
        </button>
        {currentWeather && (
          <button type="button" disabled={loading} onClick={() => addLocation(currentWeather.coordinates)}
            className="flex h-11 items-center gap-2 rounded-xl border border-[var(--border)] px-4 text-sm font-semibold">
            <GitCompareArrows size={16} /> Add selected city
          </button>
        )}
      </form>
      {error && <p role="alert" className="mt-2 text-sm text-rose-700">{error}</p>}

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cities.map(({ id, current, precipitationProbability, rainVolumeMm, snowVolumeMm, temperatureChange, airQuality }) => (
          <article key={id} className="weather-card relative rounded-2xl p-4">
            <button type="button" onClick={() => setCities((items) => items.filter((city) => city.id !== id))}
              aria-label={`Remove ${current.city} from comparison`} className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-lg muted hover:bg-[var(--surface-soft)]">
              <X size={15} />
            </button>
            <p className="pr-8 text-sm font-bold">{current.city}, {current.country}</p>
            <div className="mt-3 flex items-center gap-3">
              {current.icon && <img src={`https://openweathermap.org/img/wn/${current.icon}.png`} alt={current.description} className="h-12 w-12" />}
              <div>
                <p className="text-3xl font-semibold">{formatTemperature(current.temperature, unit)}</p>
                <p className="text-xs capitalize muted">{current.description}</p>
              </div>
            </div>
            <p className="mt-2 text-[11px] muted">Local weather time {formatLocalTime(current.timestamp, current.timezoneOffset, current.timezoneName)} · same next-24-hour period</p>
            <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
              <Metric label="Feels like" value={formatTemperature(current.feelsLike, unit)} />
              <Metric label="Humidity" value={typeof current.humidity === 'number' ? `${current.humidity}%` : 'Unavailable'} />
              <Metric label="Wind" value={formatWindSpeed(current.windSpeed, windUnit)} />
              <Metric label="24-hour temperature" value={formatTemperatureDelta(temperatureChange, unit)} />
              <Metric label="Rain chance" value={precipitationProbability === null ? 'Unavailable' : `${Math.round(precipitationProbability * 100)}%`} />
              <Metric label="Forecast rain" value={rainVolumeMm === null ? 'Unavailable' : `${rainVolumeMm.toFixed(1)} mm`} />
              <Metric label="Forecast snow" value={snowVolumeMm === null ? 'Unavailable' : `${snowVolumeMm.toFixed(1)} mm`} />
              <Metric label="Air quality (OWM 1–5)" value={airQuality ? `${['Good', 'Fair', 'Moderate', 'Poor', 'Very poor'][airQuality.index - 1]} · ${airQuality.index}/5` : 'Unavailable'} />
            </dl>
          </article>
        ))}
      </div>
    </section>
  )
}

function sumAvailable(values) {
  const available = values.filter((value) => typeof value === 'number' && Number.isFinite(value))
  return available.length ? available.reduce((sum, value) => sum + value, 0) : null
}

function Metric({ label, value }) {
  return <div><dt className="muted">{label}</dt><dd className="mt-0.5 font-semibold">{value}</dd></div>
}
