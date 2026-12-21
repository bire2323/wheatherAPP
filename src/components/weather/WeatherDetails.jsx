import { Cloud, CloudRain, Compass, Droplets, Eye, Gauge, Sunrise, Sunset, Wind } from 'lucide-react'
import WeatherDetailCard from './WeatherDetailCard'
import { formatLocalTime } from '../../utils/dateFormatting'
import { getWindDirectionLabel } from '../../utils/weatherHelpers'

export default function WeatherDetails({ weather }) {
  const valueOrUnavailable = (value, suffix = '') =>
    typeof value === 'number' ? `${value}${suffix}` : 'Unavailable'

  const items = [
    { icon: Droplets, label: 'Humidity', value: valueOrUnavailable(weather.humidity, '%') },
    { icon: Wind, label: 'Wind Speed', value: typeof weather.windSpeed === 'number' ? `${Math.round(weather.windSpeed * 3.6)} km/h` : 'Unavailable' },
    { icon: Compass, label: 'Wind Direction', value: getWindDirectionLabel(weather.windDirection) },
    { icon: Wind, label: 'Wind Gust', value: typeof weather.windGust === 'number' ? `${Math.round(weather.windGust * 3.6)} km/h` : 'Unavailable' },
    { icon: Gauge, label: 'Pressure', value: valueOrUnavailable(weather.pressure, ' hPa') },
    { icon: Eye, label: 'Visibility', value: typeof weather.visibility === 'number' ? `${(weather.visibility / 1000).toFixed(1)} km` : 'Unavailable' },
    { icon: Sunrise, label: 'Sunrise', value: weather.sunrise ? formatLocalTime(weather.sunrise, weather.timezoneOffset) : 'Unavailable' },
    { icon: Sunset, label: 'Sunset', value: weather.sunset ? formatLocalTime(weather.sunset, weather.timezoneOffset) : 'Unavailable' },
    { icon: Cloud, label: 'Cloud Cover', value: valueOrUnavailable(weather.cloudCoverage, '%') },
    { icon: CloudRain, label: 'Precipitation', value: typeof weather.rainVolumeMm === 'number' ? `${weather.rainVolumeMm.toFixed(1)} mm` : 'Unavailable' },
  ]

  return (
    <section className="order-4 md:order-3">
      <div className="mb-4 flex items-end justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--accent)]">At a glance</p>
          <h2 className="mt-1 text-xl font-bold">Weather details</h2>
        </div>
        <span className="hidden text-sm muted sm:block">Live conditions</span>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {items.map((item) => <WeatherDetailCard key={item.label} {...item} />)}
      </div>
    </section>
  )
}
