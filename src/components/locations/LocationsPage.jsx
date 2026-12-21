import { useEffect, useState } from 'react'
import { Clock3, MapPin, Star, Trash2 } from 'lucide-react'
import { getWeatherByCoordinates } from '../../services/weatherService'
import { formatTemperature } from '../../utils/temperature'
import { formatWindSpeed } from '../../utils/measurementFormatting'
import CityComparison from './CityComparison'

export default function LocationsPage({
  favorites, recentSearches, currentWeather, unit, windUnit, onSelect, onToggleFavorite, onClearRecent, onLocate,
}) {
  const [summaries, setSummaries] = useState({})

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    if (!favorites.length) return () => controller.abort()

    Promise.all(favorites.map(async (location) => {
      try {
        const current = await getWeatherByCoordinates(location.lat, location.lon, controller.signal)
        return [location.id, current]
      } catch (error) {
        if (error.name !== 'AbortError') return [location.id, null]
        return [location.id, null]
      }
    })).then((results) => {
      if (active) setSummaries(Object.fromEntries(results))
    })
    return () => {
      active = false
      controller.abort()
    }
  }, [favorites])

  return (
    <div className="space-y-8">
      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--accent)]">Personal places</p>
            <h2 className="mt-1 text-2xl font-bold">My cities</h2>
          </div>
          <button type="button" onClick={onLocate} className="flex min-h-10 items-center gap-2 rounded-xl bg-[var(--accent)] px-4 text-sm font-bold text-white">
            <MapPin size={16} /> Use current location
          </button>
        </div>
        {favorites.length ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {favorites.map((location) => {
              const weather = summaries[location.id]
              const summaryLoaded = Object.prototype.hasOwnProperty.call(summaries, location.id)
              return (
                <article key={location.id} className="weather-card relative rounded-2xl p-4">
                  <button type="button" onClick={() => onToggleFavorite(location)} aria-label={`Remove ${location.city} from favorites`}
                    className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-xl text-amber-500 hover:bg-[var(--surface-soft)]">
                    <Star size={18} fill="currentColor" />
                  </button>
                  <button type="button" onClick={() => onSelect(location)} className="block w-full pr-8 text-left">
                    <p className="text-sm font-bold">{location.city}, {location.country}</p>
                    {weather ? (
                      <div className="mt-3 flex items-center gap-2">
                        {weather.icon && <img src={`https://openweathermap.org/img/wn/${weather.icon}.png`} alt={weather.description} className="h-12 w-12" />}
                        <div>
                          <p className="text-2xl font-semibold">{formatTemperature(weather.temperature, unit)}</p>
                          <p className="text-xs capitalize muted">{weather.description}</p>
                        </div>
                      </div>
                    ) : (
                      <p className="mt-3 text-sm muted">{summaryLoaded ? 'Weather summary unavailable' : 'Loading weather summary…'}</p>
                    )}
                    {weather && <p className="mt-2 text-xs muted">Wind {formatWindSpeed(weather.windSpeed, windUnit)}</p>}
                  </button>
                </article>
              )
            })}
          </div>
        ) : (
          <p className="surface rounded-2xl p-5 text-sm muted">No saved cities yet. Use the star on the weather overview to add one.</p>
        )}
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-lg font-bold"><Clock3 size={18} /> Recent searches</h2>
          {recentSearches.length > 0 && <button type="button" onClick={onClearRecent} className="flex items-center gap-1 text-xs font-semibold muted"><Trash2 size={14} /> Clear</button>}
        </div>
        {recentSearches.length ? (
          <div className="flex flex-wrap gap-2">
            {recentSearches.map((location) => (
              <button key={location.id} type="button" onClick={() => onSelect(location)}
                className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-medium hover:border-[var(--accent)]">
                {location.city}{location.country ? `, ${location.country}` : ''}
              </button>
            ))}
          </div>
        ) : <p className="text-sm muted">Searched cities will appear here.</p>}
      </section>

      <CityComparison unit={unit} windUnit={windUnit} currentWeather={currentWeather} />
    </div>
  )
}
