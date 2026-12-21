export function formatWindSpeed(metresPerSecond, unit = 'km/h') {
  if (typeof metresPerSecond !== 'number' || !Number.isFinite(metresPerSecond)) return 'Unavailable'
  const value = unit === 'mph'
    ? metresPerSecond * 2.236936
    : unit === 'm/s'
      ? metresPerSecond
      : metresPerSecond * 3.6
  const rounded = unit === 'm/s' ? value.toFixed(1) : Math.round(value)
  return `${rounded} ${unit}`
}

export function formatVisibility(metres, unit = 'km') {
  if (typeof metres !== 'number' || !Number.isFinite(metres)) return 'Unavailable'
  const value = unit === 'mi' ? metres / 1609.344 : metres / 1000
  return `${value.toFixed(1)} ${unit}`
}
