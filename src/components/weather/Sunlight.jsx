import { useEffect, useState } from 'react'
import { Sunrise, Sunset } from 'lucide-react'
import { formatLocalTime } from '../../utils/dateFormatting'
import { getSolarSummary } from '../../utils/weatherIntelligence'

function formatDuration(seconds) {
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  return `${hours}h ${minutes % 60}m`
}

export default function Sunlight({ weather }) {
  const [now, setNow] = useState(() => Date.now() / 1000)
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now() / 1000), 60_000)
    return () => window.clearInterval(timer)
  }, [])
  const solar = getSolarSummary(weather.sunrise, weather.sunset, now)

  return (
    <section className="weather-card rounded-[22px] p-4 sm:p-5" aria-labelledby="sunlight-heading">
      <div className="mb-3">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--accent)]">Daylight</p>
        <h2 id="sunlight-heading" className="mt-1 text-lg font-bold">Sunrise & sunset</h2>
      </div>
      {solar ? (
        <>
          <div className="grid grid-cols-2 gap-3">
            <SolarTime icon={Sunrise} label="Sunrise" value={formatLocalTime(weather.sunrise, weather.timezoneOffset, weather.timezoneName)} />
            <SolarTime icon={Sunset} label="Sunset" value={formatLocalTime(weather.sunset, weather.timezoneOffset, weather.timezoneName)} />
          </div>
          <p className="mt-4 text-sm">
            Daylight duration <strong className="ml-1">{formatDuration(solar.secondsOfDaylight)}</strong>
          </p>
          <p className="mt-1 text-xs muted">
            {solar.nextEvent
              ? `${solar.nextEvent.label} in ${formatDuration(solar.secondsUntilNextEvent)}`
              : 'The next sunrise time is not included in the current weather response.'}
          </p>
        </>
      ) : <p className="text-sm muted">Sunrise and sunset data are unavailable.</p>}
      <DataSourceNote />
    </section>
  )
}

function SolarTime({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-2 rounded-xl bg-[var(--surface-soft)] p-3">
      <Icon size={18} className="text-[var(--accent)]" />
      <div>
        <p className="text-[10px] muted">{label}</p>
        <p className="text-sm font-bold">{value}</p>
      </div>
    </div>
  )
}

function DataSourceNote() {
  return <p className="mt-3 text-[10px] muted">Times and daylight duration use provider sunrise/sunset timestamps.</p>
}
