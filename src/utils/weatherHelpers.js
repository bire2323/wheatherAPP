export function getLocalParts(timestamp, timezoneOffset = 0) {
  const shifted = new Date((timestamp + timezoneOffset) * 1000)
  const date = shifted.toISOString()
  return { dateKey: date.slice(0, 10), hour: shifted.getUTCHours(), shifted }
}

export function groupForecastByDay(entries, timezoneOffset = 0) {
  const groups = new Map()
  entries.forEach((entry) => {
    const { dateKey, hour } = getLocalParts(entry.timestamp, timezoneOffset)
    if (!groups.has(dateKey)) groups.set(dateKey, [])
    groups.get(dateKey).push({ ...entry, localHour: hour })
  })

  return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b)).slice(0, 5).map(([dateKey, dayEntries]) => {
    const midday = dayEntries.reduce((best, entry) =>
      Math.abs(entry.localHour - 12) < Math.abs(best.localHour - 12) ? entry : best
    )
    return {
      dateKey,
      minTemp: Math.min(...dayEntries.map((entry) => entry.temperatureMin ?? entry.temperature)),
      maxTemp: Math.max(...dayEntries.map((entry) => entry.temperatureMax ?? entry.temperature)),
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
    }
  })
}

function maxOfAvailable(values) {
  const available = values.filter((value) => typeof value === 'number')
  return available.length ? Math.max(...available) : null
}

function sumOfAvailable(values) {
  const available = values.filter((value) => typeof value === 'number')
  return available.length ? available.reduce((total, value) => total + value, 0) : null
}

function averageOfAvailable(values) {
  const available = values.filter((value) => typeof value === 'number')
  return available.length ? available.reduce((total, value) => total + value, 0) / available.length : null
}

export function getWindDirectionLabel(degrees) {
  if (typeof degrees !== 'number') return 'Unavailable'
  const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW']
  return directions[Math.round(((degrees % 360) + 360) % 360 / 22.5) % directions.length]
}
