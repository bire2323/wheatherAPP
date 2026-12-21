export function formatLocalDate(timestamp, timezoneOffset = 0) {
  const local = new Date((timestamp + timezoneOffset) * 1000)
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC',
  }).format(local)
}

export function formatForecastDate(dateKey) {
  const date = new Date(`${dateKey}T12:00:00Z`)
  return {
    day: new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'UTC' }).format(date),
    date: new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(date),
  }
}

export function formatLocalTime(timestamp, timezoneOffset = 0) {
  const local = new Date((timestamp + timezoneOffset) * 1000)
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric', minute: '2-digit', timeZone: 'UTC',
  }).format(local)
}
