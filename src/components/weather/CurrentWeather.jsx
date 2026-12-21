import { useState } from 'react'
import {
  Cloud, CloudDrizzle, CloudLightning, CloudRain, CloudSun, Droplets, MapPin, Moon, Snowflake, Star, Sun, Wind,
} from 'lucide-react'
import { formatLocalDate, formatLocalTime } from '../../utils/dateFormatting'
import { formatTemperature } from '../../utils/temperature'
import { formatWindSpeed } from '../../utils/measurementFormatting'
import DataFreshness from './DataFreshness'

export default function CurrentWeather({ weather, unit, windUnit, currentError, gradient, isFavorite, onToggleFavorite }) {
  return (
    <section aria-label={`Current weather in ${weather.city}, ${weather.country}`} className="relative min-h-[370px] overflow-hidden rounded-[28px] px-6 py-7 text-white shadow-[0_24px_55px_rgba(35,72,112,0.22)] md:min-h-[390px] md:px-10 md:py-9"
      style={{ background: gradient }}>
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_82%_18%,rgba(255,255,255,0.22),transparent_22%),linear-gradient(110deg,rgba(255,255,255,0.08),transparent_58%)]" />
      <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full border border-white/15" />
      <div className="absolute -bottom-28 right-20 h-64 w-64 rounded-full border border-white/10" />
      <div className="relative z-10">
        <div>
          <p className="flex items-center gap-1.5 text-sm font-medium text-white/85"><MapPin size={14} /> {weather.city}, {weather.country}</p>
          <h2 className="mt-2 text-[15px] text-white/80">{formatLocalDate(weather.timestamp, weather.timezoneOffset, weather.timezoneName)}</h2>
          <p className="mt-1 text-sm text-white/75">{formatLocalTime(weather.timestamp, weather.timezoneOffset, weather.timezoneName)} local time</p>
        </div>
        <button type="button" onClick={onToggleFavorite} aria-pressed={isFavorite}
          aria-label={isFavorite ? 'Remove city from favorites' : 'Add city to favorites'}
          className="absolute right-0 top-0 grid h-10 w-10 place-items-center rounded-xl border border-white/20 bg-white/10 text-white backdrop-blur-md hover:bg-white/20">
          <Star size={18} fill={isFavorite ? 'currentColor' : 'none'} />
        </button>

        <div className="mt-2 grid grid-cols-[1fr_auto] items-center gap-0 sm:mt-0 md:grid-cols-[1fr_auto]">
          <div className="min-w-0">
            <div className="flex flex-wrap items-end gap-x-3 gap-y-1">
              <span className="text-[72px] font-light leading-[0.9] tracking-[-0.075em] sm:text-[90px] md:text-[108px]">{formatTemperature(weather.temperature, unit)}</span>
              <div className="pb-2">
                <p className="max-w-[150px] text-sm font-semibold capitalize sm:text-lg">{weather.description}</p>
                <p className="mt-1 text-xs text-white/75 sm:text-sm">Feels like {formatTemperature(weather.feelsLike, unit)}</p>
              </div>
            </div>
          </div>
          <WeatherIllustration key={weather.icon} weather={weather} />
        </div>

        <div className="mt-1 flex gap-2 text-xs sm:mt-2">
          <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-white/90">High <strong className="ml-1 text-white">{formatTemperature(weather.temperatureMax, unit)}</strong></span>
          <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-white/90">Low <strong className="ml-1 text-white">{formatTemperature(weather.temperatureMin, unit)}</strong></span>
        </div>

        <div className="mt-5 grid grid-cols-3 divide-x divide-white/15 rounded-2xl border border-white/15 bg-slate-950/20 px-2 py-3 text-center backdrop-blur-md sm:mt-6 sm:px-4">
          <QuickMetric label="Humidity" value={typeof weather.humidity === 'number' ? `${weather.humidity}%` : 'Unavailable'} icon={Droplets} />
          <QuickMetric label="Wind" value={formatWindSpeed(weather.windSpeed, windUnit)} icon={Wind} />
          <QuickMetric label="Pressure" value={typeof weather.pressure === 'number' ? `${weather.pressure} hPa` : 'Unavailable'} icon={null} />
        </div>
      </div>
      <DataFreshness label="Current conditions" data={weather} error={currentError} className="mt-3 text-right text-white/65" />
    </section>
  )
}

function QuickMetric({ label, value, icon: Icon }) {
  return (
    <div className="flex min-w-0 flex-col items-center justify-center px-1 sm:flex-row sm:gap-2">
      {Icon && <Icon size={14} className="mb-1 text-white/70 sm:mb-0" />}
      <div className="min-w-0">
        <p className="text-[9px] leading-tight text-white/65 sm:text-[10px]">{label}</p>
        <p className="mt-0.5 truncate text-xs font-semibold text-white sm:text-sm">{value}</p>
      </div>
    </div>
  )
}

function WeatherIllustration({ weather }) {
  const [iconFailed, setIconFailed] = useState(false)
  const condition = weather.condition.toLowerCase()
  const Icon = weather.icon?.endsWith('n')
    ? Moon
    : condition.includes('thunder')
      ? CloudLightning
      : condition.includes('snow')
        ? Snowflake
        : condition.includes('rain')
          ? CloudRain
          : condition.includes('drizzle')
            ? CloudDrizzle
            : condition.includes('cloud')
              ? Cloud
              : condition.includes('clear')
                ? Sun
                : CloudSun

  return (
    <div className="relative grid h-36 w-36 shrink-0 place-items-center sm:h-40 sm:w-40 md:h-60 md:w-60">
      <span className="absolute inset-2 rounded-full bg-white/10 blur-2xl" />
      {weather.icon && !iconFailed ? (
        <img
          src={`https://openweathermap.org/img/wn/${weather.icon}@4x.png`}
          alt={`${weather.description} weather icon`}
          className="icon-weather relative z-10 h-full w-full object-contain"
          onError={() => setIconFailed(true)}
        />
      ) : (
        <Icon aria-label={`${weather.description} weather icon`} className="relative z-10 h-24 w-24 text-white/90 drop-shadow-lg md:h-36 md:w-36" strokeWidth={1.2} />
      )}
    </div>
  )
}
