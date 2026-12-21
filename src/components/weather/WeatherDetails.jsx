import { Cloud, CloudRain, Droplets, Eye, Gauge, Navigation, Wind } from 'lucide-react'
import WeatherDetailCard from './WeatherDetailCard'
import { getWindDirectionLabel } from '../../utils/weatherHelpers'
import { formatVisibility, formatWindSpeed } from '../../utils/measurementFormatting'

export default function WeatherDetails({ weather, windUnit, distanceUnit }) {
  const valueOrUnavailable = (value, suffix = '') =>
    typeof value === 'number' ? `${value}${suffix}` : 'Unavailable'
  const precipitation = [
    typeof weather.rainVolumeMm === 'number' ? `${weather.rainVolumeMm.toFixed(1)} mm rain` : null,
    typeof weather.snowVolumeMm === 'number' ? `${weather.snowVolumeMm.toFixed(1)} mm snow` : null,
  ].filter(Boolean).join(' · ') || 'Unavailable'

  const items = [
    { icon: Droplets, label: 'Humidity', value: valueOrUnavailable(weather.humidity, '%') },
    { icon: Wind, label: 'Wind Speed', value: formatWindSpeed(weather.windSpeed, windUnit) },
    { icon: Navigation, label: 'Wind Direction', value: getWindDirectionLabel(weather.windDirection), rotation: weather.windDirection },
    { icon: Wind, label: 'Wind Gust', value: formatWindSpeed(weather.windGust, windUnit) },
    { icon: Gauge, label: 'Pressure', value: valueOrUnavailable(weather.pressure, ' hPa') },
    { icon: Eye, label: 'Visibility', value: formatVisibility(weather.visibility, distanceUnit) },
    { icon: Cloud, label: 'Cloud Cover', value: valueOrUnavailable(weather.cloudCoverage, '%') },
    { icon: CloudRain, label: 'Rain / Snow', value: precipitation },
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
