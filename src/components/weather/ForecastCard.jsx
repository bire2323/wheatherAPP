import { formatForecastDate } from '../../utils/dateFormatting'
import { formatTemperature } from '../../utils/temperature'
import { formatWindSpeed } from '../../utils/measurementFormatting'

export default function ForecastCard({ day, unit, windUnit, featured }) {
  const date = formatForecastDate(day.dateKey)
  const iconUrl = day.icon ? `https://openweathermap.org/img/wn/${day.icon}@2x.png` : null
  return (
    <article className={`weather-card forecast-card relative flex min-w-0 items-center justify-between rounded-[18px] px-3 py-2.5 text-left transition-all sm:flex-col sm:rounded-[20px] sm:px-3 sm:py-5 sm:text-center ${featured ? 'ring-1 ring-[color:var(--accent)]/25' : ''}`}>
      <div className="w-auto shrink-0 sm:w-full sm:shrink">
        <p className="text-sm font-bold sm:text-base">{date.day}</p>
        <p className="mt-0.5 text-[11px] muted sm:text-xs">{date.date}</p>
      </div>
      {iconUrl && <img src={iconUrl} alt={`${day.description} forecast`} className="h-10 w-10 shrink-0 object-contain sm:my-1 sm:h-16 sm:w-16"
        onError={(event) => { event.currentTarget.style.display = 'none' }} />}
      <p className="hidden w-full truncate text-[10px] capitalize muted sm:block sm:text-xs">{day.description}</p>
      <div className="min-w-0 flex-1 px-2 sm:hidden">
        <p className="truncate text-[11px] capitalize muted">{day.description}</p>
        {typeof day.precipitationProbability === 'number' && day.precipitationProbability > 0 && (
          <p className="mt-0.5 text-[10px]" style={{ color: 'var(--accent)' }}>{Math.round(day.precipitationProbability * 100)}% rain chance</p>
        )}
        {typeof day.totalRainMm === 'number' && day.totalRainMm > 0 && (
          <p className="text-[9px] muted">{day.totalRainMm.toFixed(1)} mm expected</p>
        )}
        {typeof day.totalSnowMm === 'number' && day.totalSnowMm > 0 && (
          <p className="text-[9px] muted">{day.totalSnowMm.toFixed(1)} mm snow</p>
        )}
      </div>
      <div className="flex shrink-0 items-center justify-end gap-1.5 sm:mt-2 sm:w-full sm:justify-center sm:gap-2">
        <span className="text-sm font-bold sm:text-base">{formatTemperature(day.maxTemp, unit)}</span>
        <span className="text-xs muted sm:text-base">{formatTemperature(day.minTemp, unit)}</span>
      </div>
      <div className="mt-2 hidden w-full justify-center gap-2 text-[10px] muted sm:flex">
        {typeof day.precipitationProbability === 'number' && <span>{Math.round(day.precipitationProbability * 100)}% rain</span>}
        {typeof day.totalRainMm === 'number' && day.totalRainMm > 0 && <span>{day.totalRainMm.toFixed(1)} mm</span>}
        {typeof day.totalSnowMm === 'number' && day.totalSnowMm > 0 && <span>{day.totalSnowMm.toFixed(1)} mm snow</span>}
        {typeof day.windSpeed === 'number' && <span>{formatWindSpeed(day.windSpeed, windUnit)} wind</span>}
      </div>
    </article>
  )
}
