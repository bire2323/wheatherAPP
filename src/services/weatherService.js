import tzLookup from 'tz-lookup'

const BASE_URL = 'https://api.openweathermap.org'
const responseCache = new Map()
const responseMetadata = new WeakMap()

export class WeatherApiError extends Error {
  constructor(message, code, status = null) {
    super(message)
    this.name = 'WeatherApiError'
    this.code = code
    this.status = status
  }
}

function getApiKey() {
  const key = import.meta.env.VITE_OPENWEATHER_API_KEY?.trim()
  if (!key || key === 'your_api_key') {
    throw new WeatherApiError(
      'Add VITE_OPENWEATHER_API_KEY to .env.local, then restart the Vite development server.',
      'MISSING_API_KEY',
    )
  }
  return key
}

async function request(url, signal, forceRefresh = false) {
  const parsedUrl = new URL(url)
  const endpoint = parsedUrl.pathname
  const cacheKeyUrl = new URL(url)
  cacheKeyUrl.searchParams.delete('appid')
  const cacheKey = cacheKeyUrl.toString()
  const cached = responseCache.get(cacheKey)
  if (!forceRefresh && cached && cached.expiresAt > Date.now()) {
    responseMetadata.set(cached.payload, { isCached: true, fetchedAt: cached.fetchedAt })
    return cached.payload
  }
  if (cached) responseCache.delete(cacheKey)

  let response
  try {
    response = await fetch(url, { signal })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    console.warn('[weather-api] network request failed', { endpoint, message: 'Network request failed before an HTTP response.' })
    throw new WeatherApiError('Unable to connect to the weather service.', 'NETWORK_ERROR')
  }

  let payload
  try {
    payload = await response.json()
  } catch {
    payload = null
  }

  if (!response.ok) {
    const providerMessage = sanitizeMessage(payload?.message, getApiKey())
    console.warn('[weather-api] request rejected', {
      endpoint,
      status: response.status,
      message: providerMessage || response.statusText || 'No provider message',
    })
    if (response.status === 401) {
      const awaitingActivation = /not activated|activation pending|not active/i.test(providerMessage)
      const message = awaitingActivation
        ? 'This OpenWeatherMap API key is awaiting activation. Allow time for activation, then try again.'
        : 'OpenWeatherMap rejected the API key. Check that the VITE_OPENWEATHER_API_KEY value is correct and active. Newly created keys can take time to activate.'
      throw new WeatherApiError(message, awaitingActivation ? 'API_KEY_PENDING' : 'INVALID_API_KEY', response.status)
    }
    if (response.status === 403) {
      throw new WeatherApiError('This endpoint is unavailable under the current OpenWeatherMap subscription.', 'ACCESS_LIMITED', response.status)
    }
    if (response.status === 429) {
      throw new WeatherApiError('The weather service rate limit was reached. Please try again shortly.', 'RATE_LIMIT', response.status)
    }
    if (response.status === 404) {
      const isLocationEndpoint = endpoint.includes('/geo/') || endpoint.endsWith('/weather')
      throw new WeatherApiError(
        isLocationEndpoint ? 'The requested location could not be found.' : 'This OpenWeatherMap endpoint is unavailable.',
        isLocationEndpoint ? 'NOT_FOUND' : 'ENDPOINT_UNAVAILABLE',
        response.status,
      )
    }
    if (response.status >= 500) {
      throw new WeatherApiError('The weather service is temporarily unavailable.', 'SERVER_ERROR', response.status)
    }
    throw new WeatherApiError('Weather data could not be retrieved.', 'API_ERROR', response.status)
  }
  if (!payload || typeof payload !== 'object') {
    console.warn('[weather-api] malformed successful response', { endpoint, status: response.status, message: 'Expected a JSON object.' })
    throw new WeatherApiError('The weather service returned an unreadable response.', 'MALFORMED_RESPONSE', response.status)
  }
  const fetchedAt = Date.now()
  responseMetadata.set(payload, { isCached: false, fetchedAt })
  const ttl = endpoint.includes('/forecast') || endpoint.includes('/air_pollution') || endpoint.includes('/uvi')
    ? 5 * 60 * 1000
    : 60 * 1000
  responseCache.set(cacheKey, { payload, expiresAt: fetchedAt + ttl, fetchedAt })
  return payload
}

function sanitizeMessage(message, key) {
  if (typeof message !== 'string') return ''
  return message
    .replaceAll(key, '[redacted]')
    .replace(/[\r\n\t]+/g, ' ')
    .slice(0, 240)
}

export async function geocodeCity(city, signal) {
  const data = await request(
    `${BASE_URL}/geo/1.0/direct?q=${encodeURIComponent(city)}&limit=5&appid=${encodeURIComponent(getApiKey())}`,
    signal,
  )
  if (!Array.isArray(data) || data.length === 0) throw new Error('City not found.')
  return data
}

export async function getWeatherByCity(city, signal) {
  const locations = await geocodeCity(city, signal)
  const location = locations[0]
  return getWeatherDataByCoordinates(location.lat, location.lon, signal)
}

export async function reverseGeocodeCity(lat, lon, signal) {
  const locations = await request(
    `${BASE_URL}/geo/1.0/reverse?lat=${lat}&lon=${lon}&limit=1&appid=${encodeURIComponent(getApiKey())}`,
    signal,
  )
  if (!Array.isArray(locations) || !locations[0]) {
    throw new WeatherApiError('Could not resolve a city name for the current location.', 'GEOCODING_FAILED')
  }
  return locations[0]
}

export async function getWeatherDataByCoordinates(lat, lon, signal, forceRefresh = false) {
  const [current, forecast, airQuality, uvIndex] = await Promise.allSettled([
    getWeatherByCoordinates(lat, lon, signal, forceRefresh),
    getWeatherForecast(lat, lon, signal, forceRefresh),
    getAirQuality(lat, lon, signal, forceRefresh),
    getUvIndex(lat, lon, signal, forceRefresh),
  ])
  if (current.status === 'rejected') throw current.reason
  return {
    current: current.value,
    forecast: forecast.status === 'fulfilled' ? forecast.value : null,
    forecastError: forecast.status === 'rejected' ? forecast.reason : null,
    airQuality: airQuality.status === 'fulfilled' ? airQuality.value : null,
    airQualityError: airQuality.status === 'rejected' ? airQuality.reason : null,
    uvIndex: uvIndex.status === 'fulfilled' ? uvIndex.value : null,
    uvError: uvIndex.status === 'rejected' ? uvIndex.reason : null,
  }
}

export async function getWeatherByCoordinates(lat, lon, signal, forceRefresh = false) {
  const data = await request(
    `${BASE_URL}/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${encodeURIComponent(getApiKey())}`,
    signal,
    forceRefresh,
  )
  return normalizeCurrentWeather(data)
}

export async function getWeatherForecast(lat, lon, signal, forceRefresh = false) {
  const data = await request(
    `${BASE_URL}/data/2.5/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${encodeURIComponent(getApiKey())}`,
    signal,
    forceRefresh,
  )
  if (!Array.isArray(data.list)
    || !Number.isFinite(data.city?.coord?.lat)
    || !Number.isFinite(data.city?.coord?.lon)) {
    throw new WeatherApiError('The forecast response is incomplete.', 'MALFORMED_RESPONSE')
  }
  return {
    timezoneOffset: data.city?.timezone ?? 0,
    timezoneName: tzLookup(data.city.coord.lat, data.city.coord.lon),
    ...responseMetadata.get(data),
    entries: data.list.map((entry) => ({
      timestamp: entry.dt,
      temperature: entry.main?.temp,
      feelsLike: entry.main?.feels_like,
      temperatureMin: entry.main?.temp_min,
      temperatureMax: entry.main?.temp_max,
      humidity: entry.main?.humidity,
      precipitationProbability: typeof entry.pop === 'number' ? entry.pop : null,
      rainVolumeMm: typeof entry.rain?.['3h'] === 'number' ? entry.rain['3h'] : null,
      snowVolumeMm: typeof entry.snow?.['3h'] === 'number' ? entry.snow['3h'] : null,
      windSpeed: entry.wind?.speed,
      windDirection: entry.wind?.deg,
      windGust: entry.wind?.gust,
      condition: entry.weather?.[0]?.main ?? 'Unavailable',
      description: entry.weather?.[0]?.description ?? 'Unavailable',
      icon: entry.weather?.[0]?.icon ?? null,
    })),
  }
}

export async function getAirQuality(lat, lon, signal, forceRefresh = false) {
  const data = await request(
    `${BASE_URL}/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${encodeURIComponent(getApiKey())}`,
    signal,
    forceRefresh,
  )
  const observation = data.list?.[0]
  if (!observation
    || !Number.isInteger(observation.main?.aqi)
    || observation.main.aqi < 1
    || observation.main.aqi > 5
    || !observation.components) {
    throw new WeatherApiError('The air quality response is incomplete.', 'MALFORMED_RESPONSE')
  }
  return {
    timestamp: observation.dt,
    ...responseMetadata.get(data),
    index: observation.main.aqi,
    pollutants: {
      pm2_5: observation.components.pm2_5,
      pm10: observation.components.pm10,
      no2: observation.components.no2,
      o3: observation.components.o3,
      so2: observation.components.so2,
      co: observation.components.co,
      nh3: observation.components.nh3,
    },
  }
}

export async function getUvIndex(lat, lon, signal, forceRefresh = false) {
  const data = await request(
    `${BASE_URL}/data/2.5/uvi?lat=${lat}&lon=${lon}&appid=${encodeURIComponent(getApiKey())}`,
    signal,
    forceRefresh,
  )
  if (typeof data.value !== 'number' || typeof data.date !== 'number') {
    throw new WeatherApiError('The UV index response is incomplete.', 'MALFORMED_RESPONSE')
  }
  return { value: data.value, timestamp: data.date, ...responseMetadata.get(data) }
}

function normalizeCurrentWeather(data) {
  if (!Number.isFinite(data.main?.temp)
    || !Array.isArray(data.weather)
    || !Number.isFinite(data.coord?.lat)
    || !Number.isFinite(data.coord?.lon)) {
    throw new WeatherApiError('The weather response is incomplete.', 'MALFORMED_RESPONSE')
  }
  return {
    city: data.name,
    country: data.sys?.country ?? '',
    coordinates: { lat: data.coord?.lat, lon: data.coord?.lon },
    timezoneName: tzLookup(data.coord.lat, data.coord.lon),
    timestamp: data.dt,
    ...responseMetadata.get(data),
    timezoneOffset: data.timezone ?? 0,
    temperature: data.main.temp,
    feelsLike: data.main.feels_like,
    temperatureMin: data.main.temp_min,
    temperatureMax: data.main.temp_max,
    condition: data.weather[0]?.main ?? 'Unavailable',
    description: data.weather[0]?.description ?? 'Unavailable',
    icon: data.weather[0]?.icon ?? null,
    humidity: data.main.humidity,
    windSpeed: data.wind?.speed,
    windDirection: data.wind?.deg,
    windGust: data.wind?.gust,
    pressure: data.main.pressure,
    cloudCoverage: data.clouds?.all,
    rainVolumeMm: data.rain?.['1h'] ?? data.rain?.['3h'] ?? null,
    snowVolumeMm: data.snow?.['1h'] ?? data.snow?.['3h'] ?? null,
    visibility: data.visibility,
    sunrise: data.sys?.sunrise,
    sunset: data.sys?.sunset,
  }
}
