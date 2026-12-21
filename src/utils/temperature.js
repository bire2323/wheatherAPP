export function celsiusToFahrenheit(celsius) {
  return (celsius * 9) / 5 + 32
}
export function formatTemperature(celsius, unit) {
  if (typeof celsius !== 'number') return 'Unavailable'
  const value = unit === 'F' ? celsiusToFahrenheit(celsius) : celsius
  return `${Math.round(value)}°`
}
