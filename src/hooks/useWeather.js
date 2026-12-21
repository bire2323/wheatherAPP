import { useCallback, useRef, useState } from 'react'
import { getAirQuality, getWeatherByCity, getWeatherByCoordinates, getWeatherForecast } from '../services/weatherService'

export function useWeather(initialCity) {
  const [weather, setWeather] = useState(null)
  const [forecast, setForecast] = useState(null)
  const [airQuality, setAirQuality] = useState(null)
  const [loading, setLoading] = useState(true)
  const [forecastLoading, setForecastLoading] = useState(false)
  const [airQualityLoading, setAirQualityLoading] = useState(false)
  const [error, setError] = useState('')
  const [errorCode, setErrorCode] = useState('')
  const [forecastError, setForecastError] = useState('')
  const [airQualityError, setAirQualityError] = useState('')
  const [selectedCity, setSelectedCity] = useState(initialCity)
  const [lastUpdated, setLastUpdated] = useState(null)
  const controllerRef = useRef(null)
  const requestIdRef = useRef(0)

  const loadByCity = useCallback(async (city) => {
    const trimmed = city.trim()
    if (!trimmed) {
      setError('Enter a city name to search.')
      return
    }
    controllerRef.current?.abort()
    const controller = new AbortController()
    controllerRef.current = controller
    const requestId = ++requestIdRef.current
    setLoading(true)
    setError('')
    setErrorCode('')
    setForecastError('')
    setAirQualityError('')
    setAirQualityLoading(true)
    try {
      const result = await getWeatherByCity(trimmed, controller.signal)
      if (requestId !== requestIdRef.current) return
      setWeather(result.current)
      setForecast(result.forecast)
      setForecastError(result.forecastError?.message ?? '')
      setAirQuality(result.airQuality)
      setAirQualityError(result.airQualityError?.message ?? '')
      const label = `${result.current.city}, ${result.current.country}`
      setSelectedCity(label)
      setLastUpdated(new Date())
      window.localStorage.setItem('weather-last-city', JSON.stringify(label))
    } catch (caught) {
      if (caught.name === 'AbortError' || requestId !== requestIdRef.current) return
      setError(caught.message || 'Weather data could not be retrieved.')
      setErrorCode(caught.code || '')
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false)
        setAirQualityLoading(false)
      }
    }
  }, [])

  const refresh = useCallback(async () => {
    if (!weather?.coordinates) return
    controllerRef.current?.abort()
    const controller = new AbortController()
    controllerRef.current = controller
    const requestId = ++requestIdRef.current
    setLoading(true)
    setForecastLoading(true)
    setAirQualityLoading(true)
    setError('')
    setErrorCode('')
    setForecastError('')
    setAirQualityError('')
    const [currentResult, forecastResult, airQualityResult] = await Promise.allSettled([
      getWeatherByCoordinates(weather.coordinates.lat, weather.coordinates.lon, controller.signal),
      getWeatherForecast(weather.coordinates.lat, weather.coordinates.lon, controller.signal),
      getAirQuality(weather.coordinates.lat, weather.coordinates.lon, controller.signal),
    ])
    if (requestId !== requestIdRef.current) return
    if (currentResult.status === 'fulfilled') {
      setWeather(currentResult.value)
      setLastUpdated(new Date())
    } else if (currentResult.reason.name !== 'AbortError') {
      setError(currentResult.reason.message)
      setErrorCode(currentResult.reason.code || '')
    }
    if (forecastResult.status === 'fulfilled') setForecast(forecastResult.value)
    else if (forecastResult.reason.name !== 'AbortError') setForecastError(forecastResult.reason.message)
    if (airQualityResult.status === 'fulfilled') setAirQuality(airQualityResult.value)
    else if (airQualityResult.reason.name !== 'AbortError') setAirQualityError(airQualityResult.reason.message)
    setLoading(false)
    setForecastLoading(false)
    setAirQualityLoading(false)
  }, [weather])

  const retryForecast = useCallback(async () => {
    if (!weather?.coordinates) return
    setForecastLoading(true)
    setForecastError('')
    try {
      setForecast(await getWeatherForecast(weather.coordinates.lat, weather.coordinates.lon))
    } catch (caught) {
      setForecastError(caught.message)
    } finally {
      setForecastLoading(false)
    }
  }, [weather])

  const retryAirQuality = useCallback(async () => {
    if (!weather?.coordinates) return
    setAirQualityLoading(true)
    setAirQualityError('')
    try {
      setAirQuality(await getAirQuality(weather.coordinates.lat, weather.coordinates.lon))
    } catch (caught) {
      setAirQualityError(caught.message)
    } finally {
      setAirQualityLoading(false)
    }
  }, [weather])

  return {
    weather, forecast, airQuality, loading, forecastLoading, airQualityLoading, error, errorCode, forecastError, airQualityError,
    selectedCity, lastUpdated, loadByCity, refresh, retryForecast, retryAirQuality,
  }
}
