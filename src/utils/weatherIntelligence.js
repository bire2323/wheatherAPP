import { getWindDirectionLabel, groupForecastByDay } from './weatherHelpers.js'
import { formatTemperature } from './temperature.js'
import { formatLocalTime } from './dateFormatting.js'

const DAY_SECONDS = 24 * 60 * 60

export function getNext24HourEntries(entries = [], now = Date.now() / 1000) {
  return entries
    .filter((entry) => entry.timestamp > now && entry.timestamp <= now + DAY_SECONDS)
    .sort((a, b) => a.timestamp - b.timestamp)
}

export function analyzeForecast(entries = [], timezoneOffset = 0, now = Date.now() / 1000, timeZoneName = null) {
  const next24Hours = getNext24HourEntries(entries, now)
  const first = next24Hours[0]
  const last = next24Hours[next24Hours.length - 1]
  const temperatureChange = hasNumbers(first?.temperature, last?.temperature)
    ? last.temperature - first.temperature
    : null
  const windChange = hasNumbers(first?.windSpeed, last?.windSpeed)
    ? last.windSpeed - first.windSpeed
    : null
  const directionChange = hasNumbers(first?.windDirection, last?.windDirection)
    ? Math.abs(((last.windDirection - first.windDirection + 540) % 360) - 180)
    : null
  const precipitationDataAvailable = next24Hours.some((entry) =>
    hasNumbers(entry.precipitationProbability)
    || hasNumbers(entry.rainVolumeMm)
    || hasNumbers(entry.snowVolumeMm))
  const precipitation = next24Hours.find((entry) =>
    (typeof entry.precipitationProbability === 'number' && entry.precipitationProbability >= 0.4)
    || (typeof entry.rainVolumeMm === 'number' && entry.rainVolumeMm > 0)
    || (typeof entry.snowVolumeMm === 'number' && entry.snowVolumeMm > 0))
  const days = groupForecastByDay(entries, timezoneOffset, timeZoneName)
  const dayChanges = days.slice(1).map((day, index) => {
    const previous = days[index]
    return {
      dateKey: day.dateKey,
      fromDateKey: previous.dateKey,
      meanTemperatureChange: hasNumbers(day.minTemp, day.maxTemp, previous.minTemp, previous.maxTemp)
        ? ((day.minTemp + day.maxTemp) - (previous.minTemp + previous.maxTemp)) / 2
        : null,
    }
  }).filter((day) => typeof day.meanTemperatureChange === 'number' && Math.abs(day.meanTemperatureChange) >= 5)

  return {
    next24Hours,
    temperatureChange,
    windChange,
    directionChange,
    precipitation,
    precipitationDataAvailable,
    significantDayChanges: dayChanges,
  }
}

export function buildWeatherSummary({ weather, forecast, airQuality, uvIndex, unit = 'C', now } = {}) {
  if (!weather) return []

  const analysis = analyzeForecast(forecast?.entries ?? [], forecast?.timezoneOffset ?? weather.timezoneOffset, now, forecast?.timezoneName ?? weather.timezoneName)
  const condition = weather.description || weather.condition || 'Current conditions'
  const temperature = typeof weather.temperature === 'number'
    ? `${formatTemperature(weather.temperature, unit)}${unit}`
    : null
  const summary = [`${condition}${temperature ? `, ${temperature}` : ''}.`]

  if (analysis.temperatureChange !== null) {
    if (analysis.temperatureChange >= 2) summary.push('Temperatures are expected to rise over the next 24 hours.')
    else if (analysis.temperatureChange <= -2) summary.push('Temperatures are expected to fall over the next 24 hours.')
    else summary.push('Temperatures are expected to stay relatively steady over the next 24 hours.')
  }

  if (analysis.precipitation) {
    const chance = typeof analysis.precipitation.precipitationProbability === 'number'
      ? ` (${Math.round(analysis.precipitation.precipitationProbability * 100)}% probability)`
      : ''
    const kind = typeof analysis.precipitation.snowVolumeMm === 'number' && analysis.precipitation.snowVolumeMm > 0
      ? 'snow'
      : 'rain'
    summary.push(`The forecast includes ${kind} within the next 24 hours${chance}.`)
  } else if (analysis.next24Hours.length && analysis.precipitationDataAvailable) {
    summary.push('No measurable rain or snow is shown in the available 24-hour forecast.')
  }

  if (analysis.windChange !== null && Math.abs(analysis.windChange) >= 2) {
    summary.push(analysis.windChange > 0
      ? 'Forecast wind speeds increase during the next 24 hours.'
      : 'Forecast wind speeds ease during the next 24 hours.')
  }
  if (analysis.directionChange !== null && analysis.directionChange >= 45) {
    summary.push(`Wind direction shifts from ${getWindDirectionLabel(analysis.next24Hours[0].windDirection)} to ${getWindDirectionLabel(analysis.next24Hours.at(-1).windDirection)} in the forecast.`)
  }

  if (airQuality && typeof airQuality.index === 'number') {
    const category = ['Good', 'Fair', 'Moderate', 'Poor', 'Very poor'][airQuality.index - 1]
    if (category) summary.push(`Air quality is ${category.toLowerCase()} on OpenWeatherMap's 1–5 scale.`)
  }
  if (uvIndex && typeof uvIndex.value === 'number') {
    const category = uvIndex.value < 3 ? 'low' : uvIndex.value < 6 ? 'moderate' : uvIndex.value < 8 ? 'high' : uvIndex.value < 11 ? 'very high' : 'extreme'
    summary.push(`The current UV index is ${category}.`)
  }

  return summary
}

export function getSolarSummary(sunrise, sunset, now = Date.now() / 1000) {
  if (!hasNumbers(sunrise, sunset) || sunset <= sunrise) return null
  const secondsOfDaylight = sunset - sunrise
  const nextEvent = now < sunrise
    ? { label: 'Sunrise', timestamp: sunrise }
    : now < sunset
      ? { label: 'Sunset', timestamp: sunset }
      : null

  return {
    secondsOfDaylight,
    nextEvent,
    secondsUntilNextEvent: nextEvent ? Math.max(0, nextEvent.timestamp - now) : null,
  }
}

export function getWeatherNotifications({ weather, forecast, preferences, unit = 'C', now = Date.now() / 1000 } = {}) {
  if (!weather || !forecast?.entries?.length || !preferences?.enabled) return []
  const entries = getNext24HourEntries(forecast.entries, now)
  const notifications = []
  const location = `${weather.coordinates?.lat ?? weather.city}-${weather.coordinates?.lon ?? weather.country}`

  if (preferences.rain) {
    const rain = entries.find((entry) => entry.timestamp <= now + 3 * 60 * 60
      && ((typeof entry.precipitationProbability === 'number' && entry.precipitationProbability >= 0.5)
        || (typeof entry.rainVolumeMm === 'number' && entry.rainVolumeMm > 0)
        || (typeof entry.snowVolumeMm === 'number' && entry.snowVolumeMm > 0)))
    if (rain) {
      notifications.push({
        id: `precipitation:${location}:${rain.timestamp}`,
        title: 'Precipitation in the forecast',
        body: `The forecast shows precipitation around ${formatLocalTime(rain.timestamp, forecast.timezoneOffset, forecast.timezoneName)} local time.`,
      })
    }
  }

  if (preferences.temperatureChange && entries.length > 1) {
    const first = entries[0]
    const last = entries[entries.length - 1]
    if (hasNumbers(first.temperature, last.temperature) && Math.abs(last.temperature - first.temperature) >= 5) {
      notifications.push({
        id: `temperature:${location}:${first.timestamp}:${last.timestamp}`,
        title: 'Temperature change expected',
        body: `The forecast changes by ${Math.round(Math.abs(last.temperature - first.temperature) * (unit === 'F' ? 1.8 : 1))}°${unit} over the next 24 hours.`,
      })
    }
  }
  return notifications
}

function hasNumbers(...values) {
  return values.every((value) => typeof value === 'number' && Number.isFinite(value))
}
