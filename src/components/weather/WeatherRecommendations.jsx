import { CheckCircle2, CloudRain, Shirt, Sun, Wind } from 'lucide-react'
import { formatWindSpeed } from '../../utils/measurementFormatting'

export default function WeatherRecommendations({ weather, forecast, uvIndex, windUnit }) {
  const next = forecast?.entries?.find((entry) => entry.timestamp >= weather.timestamp)
  const suggestions = []
  if (weather.temperature < 10) suggestions.push({ icon: Shirt, text: 'Consider a warm layer in these cooler temperatures.' })
  else if (weather.temperature >= 28) suggestions.push({ icon: Sun, text: 'Warm conditions: take breaks in shade and stay hydrated.' })
  if (next?.precipitationProbability >= 0.4 || (typeof next?.rainVolumeMm === 'number' && next.rainVolumeMm > 0)) {
    suggestions.push({ icon: CloudRain, text: 'Rain is possible in the next forecast period; consider carrying rain protection.' })
  }
  if (weather.windSpeed >= 8) {
    suggestions.push({ icon: Wind, text: `Breezy conditions (${formatWindSpeed(weather.windSpeed, windUnit)}); secure lightweight items outdoors.` })
  }
  if (uvIndex?.value >= 3) {
    suggestions.push({ icon: Sun, text: 'UV levels are elevated; consider shade and sun protection around midday.' })
  }
  if (!suggestions.length) {
    suggestions.push({ icon: CheckCircle2, text: 'Conditions look relatively mild for routine outdoor plans.' })
  }

  return (
    <section>
      <div className="mb-4">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--accent)]">Based on current conditions</p>
        <h2 className="mt-1 text-xl font-bold">Weather suggestions</h2>
      </div>
      <div className="grid gap-2.5 sm:grid-cols-2">
        {suggestions.map(({ icon: Icon, text }) => (
          <div key={text} className="weather-card flex items-start gap-3 rounded-2xl p-4">
            <Icon size={18} className="mt-0.5 shrink-0 text-[var(--accent)]" />
            <p className="text-sm leading-5">{text}</p>
          </div>
        ))}
      </div>
      <p className="mt-2 text-[10px] muted">General suggestions from available weather data, not safety or medical advice.</p>
    </section>
  )
}
