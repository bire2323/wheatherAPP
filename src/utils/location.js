export function getLocationId(location) {
  return `${Number(location.lat).toFixed(3)},${Number(location.lon).toFixed(3)}`
}

export function getLocationLabel(location) {
  return location.country ? `${location.city}, ${location.country}` : location.city
}
