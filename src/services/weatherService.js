const BASE_URL = 'https://api.openweathermap.org'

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

async function request(url, signal) {
  const endpoint = new URL(url).pathname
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
  const [current, forecast, airQuality] = await Promise.allSettled([
    getWeatherByCoordinates(location.lat, location.lon, signal),
    getWeatherForecast(location.lat, location.lon, signal),
    getAirQuality(location.lat, location.lon, signal),
  ])
  if (current.status === 'rejected') throw current.reason
  return {
    current: current.value,
    forecast: forecast.status === 'fulfilled' ? forecast.value : null,
    forecastError: forecast.status === 'rejected' ? forecast.reason : null,
    airQuality: airQuality.status === 'fulfilled' ? airQuality.value : null,
    airQualityError: airQuality.status === 'rejected' ? airQuality.reason : null,
  }
}

export async function getWeatherByCoordinates(lat, lon, signal) {
  const data = await request(
    `${BASE_URL}/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${encodeURIComponent(getApiKey())}`,
    signal,
  )
  return normalizeCurrentWeather(data)
}

export async function getWeatherForecast(lat, lon, signal) {
  const data = await request(
    `${BASE_URL}/data/2.5/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${encodeURIComponent(getApiKey())}`,
    signal,
  )
  if (!Array.isArray(data.list)) throw new Error('The forecast response is incomplete.')
  return {
    timezoneOffset: data.city?.timezone ?? 0,
    entries: data.list.map((entry) => ({
      timestamp: entry.dt,
      temperature: entry.main?.temp,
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

export async function getAirQuality(lat, lon, signal) {
  const data = await request(
    `${BASE_URL}/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${encodeURIComponent(getApiKey())}`,
    signal,
  )
  const observation = data.list?.[0]
  if (!observation || typeof observation.main?.aqi !== 'number' || !observation.components) {
    throw new WeatherApiError('The air quality response is incomplete.', 'MALFORMED_RESPONSE')
  }
  return {
    timestamp: observation.dt,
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

function normalizeCurrentWeather(data) {
  if (typeof data.main?.temp !== 'number' || !Array.isArray(data.weather)) {
    throw new Error('The weather response is incomplete.')
  }
  return {
    city: data.name,
    country: data.sys?.country ?? '',
    coordinates: { lat: data.coord?.lat, lon: data.coord?.lon },
    timestamp: data.dt,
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
