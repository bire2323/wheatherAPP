export function celsiusToFahrenheit(celsius) {
  return (celsius * 9) / 5 + 32
}
export function formatTemperature(celsius, unit) {
  if (typeof celsius !== 'number' || !Number.isFinite(celsius)) return 'Unavailable'
  const value = unit === 'F' ? celsiusToFahrenheit(celsius) : celsius
  return `${Math.round(value)}°`
}

export function formatTemperatureDelta(celsiusDifference, unit = 'C') {
  if (typeof celsiusDifference !== 'number' || !Number.isFinite(celsiusDifference)) return 'Unavailable'
  const difference = unit === 'F' ? celsiusDifference * 1.8 : celsiusDifference
  const sign = difference > 0 ? '+' : ''
  return `${sign}${Math.round(difference)}°${unit}`
}
