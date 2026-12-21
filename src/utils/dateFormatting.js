export function formatLocalDate(timestamp, timezoneOffset = 0, timeZoneName = null, locale = undefined) {
  const local = new Date((timestamp + (timeZoneName ? 0 : timezoneOffset)) * 1000)
  return new Intl.DateTimeFormat(locale || 'en-US', {
    weekday: 'long', month: 'long', day: 'numeric', timeZone: timeZoneName || 'UTC',
  }).format(local)
}

export function formatForecastDate(dateKey, locale = undefined) {
  const date = new Date(`${dateKey}T12:00:00Z`)
  return {
    day: new Intl.DateTimeFormat(locale || 'en-US', { weekday: 'short', timeZone: 'UTC' }).format(date),
    date: new Intl.DateTimeFormat(locale || 'en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(date),
  }
}

export function formatLocalTime(timestamp, timezoneOffset = 0, timeZoneName = null, locale = undefined) {
  const local = new Date((timestamp + (timeZoneName ? 0 : timezoneOffset)) * 1000)
  return new Intl.DateTimeFormat(locale || 'en-US', {
    hour: 'numeric', minute: '2-digit', timeZone: timeZoneName || 'UTC',
  }).format(local)
}
