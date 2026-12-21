export function getLocalParts(timestamp, timezoneOffset = 0, timeZoneName = null) {
  const instant = new Date(timestamp * 1000)
  if (timeZoneName) {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: timeZoneName,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(instant)
    const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]))
    return {
      dateKey: `${values.year}-${values.month}-${values.day}`,
      hour: Number(values.hour),
      shifted: instant,
    }
  }
  const shifted = new Date((timestamp + timezoneOffset) * 1000)
  const date = shifted.toISOString()
  return { dateKey: date.slice(0, 10), hour: shifted.getUTCHours(), shifted }
}

export function groupForecastByDay(entries, timezoneOffset = 0, timeZoneName = null) {
  const groups = new Map()
  entries.forEach((entry) => {
    const { dateKey, hour } = getLocalParts(entry.timestamp, timezoneOffset, timeZoneName)
    if (!groups.has(dateKey)) groups.set(dateKey, [])
    groups.get(dateKey).push({ ...entry, localHour: hour })
  })

  return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b)).slice(0, 5).map(([dateKey, dayEntries]) => {
    const midday = dayEntries.reduce((best, entry) =>
      Math.abs(entry.localHour - 12) < Math.abs(best.localHour - 12) ? entry : best
    )
    const temperatures = dayEntries.map((entry) => entry.temperatureMin ?? entry.temperature).filter(isFiniteNumber)
    const maximums = dayEntries.map((entry) => entry.temperatureMax ?? entry.temperature).filter(isFiniteNumber)
    return {
      dateKey,
      minTemp: temperatures.length ? Math.min(...temperatures) : null,
      maxTemp: maximums.length ? Math.max(...maximums) : null,
      condition: midday.condition,
      description: midday.description,
      icon: midday.icon,
      entryCount: dayEntries.length,
      precipitationProbability: maxOfAvailable(dayEntries.map((entry) => entry.precipitationProbability)),
      totalRainMm: sumOfAvailable(dayEntries.map((entry) => entry.rainVolumeMm)),
      totalSnowMm: sumOfAvailable(dayEntries.map((entry) => entry.snowVolumeMm)),
      windSpeed: averageOfAvailable(dayEntries.map((entry) => entry.windSpeed)),
      windGust: maxOfAvailable(dayEntries.map((entry) => entry.windGust)),
      windDirection: midday.windDirection,
      humidity: averageOfAvailable(dayEntries.map((entry) => entry.humidity)),
    }
  })
}

function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value)
}

function maxOfAvailable(values) {
  const available = values.filter(isFiniteNumber)
  return available.length ? Math.max(...available) : null
}

function sumOfAvailable(values) {
  const available = values.filter(isFiniteNumber)
  return available.length ? available.reduce((total, value) => total + value, 0) : null
}

function averageOfAvailable(values) {
  const available = values.filter(isFiniteNumber)
  return available.length ? available.reduce((total, value) => total + value, 0) / available.length : null
}

export function getWindDirectionLabel(degrees) {
  if (typeof degrees !== 'number') return 'Unavailable'
  const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW']
  return directions[Math.round(((degrees % 360) + 360) % 360 / 22.5) % directions.length]
}
