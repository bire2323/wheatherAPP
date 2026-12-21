import { useCallback, useRef, useState } from 'react'
import {
  getAirQuality,
  getUvIndex,
  getWeatherByCity,
  getWeatherDataByCoordinates,
  getWeatherForecast,
} from '../services/weatherService'
import { useLocalStorage } from './useLocalStorage'
import { getLocationId, getLocationLabel } from '../utils/location'

export function useWeather(initialCity) {
  const [weather, setWeather] = useState(null)
  const [forecast, setForecast] = useState(null)
  const [airQuality, setAirQuality] = useState(null)
  const [uvIndex, setUvIndex] = useState(null)
  const [loading, setLoading] = useState(true)
  const [forecastLoading, setForecastLoading] = useState(false)
  const [airQualityLoading, setAirQualityLoading] = useState(false)
  const [uvLoading, setUvLoading] = useState(false)
  const [error, setError] = useState('')
  const [errorCode, setErrorCode] = useState('')
  const [forecastError, setForecastError] = useState('')
  const [airQualityError, setAirQualityError] = useState('')
  const [uvError, setUvError] = useState('')
  const [selectedCity, setSelectedCity] = useState(initialCity)
  const [recentSearches, setRecentSearches] = useLocalStorage('weather-recent-searches', [])
  const controllerRef = useRef(null)
  const requestIdRef = useRef(0)
  const retryControllers = useRef({ forecast: null, airQuality: null, uv: null })
  const retryIds = useRef({ forecast: 0, airQuality: 0, uv: 0 })

  const applyWeatherResult = useCallback((result, recordRecent = true) => {
    const current = result.current
    const label = getLocationLabel(current)
    setWeather(current)
    setForecast(result.forecast)
    setForecastError(result.forecastError?.message ?? '')
    setAirQuality(result.airQuality)
    setAirQualityError(result.airQualityError?.message ?? '')
    setUvIndex(result.uvIndex)
    setUvError(result.uvError?.message ?? '')
    setSelectedCity(label)
    window.localStorage.setItem('weather-last-city', JSON.stringify(label))
    if (recordRecent) setRecentSearches((previous) => {
      const entries = Array.isArray(previous) ? previous : []
      const location = {
        id: getLocationId(current.coordinates),
        lat: current.coordinates.lat,
        lon: current.coordinates.lon,
        city: current.city,
        country: current.country,
      }
      return [location, ...entries.filter((entry) => entry?.id !== location.id)].slice(0, 8)
    })
  }, [setRecentSearches])

  const runLoad = useCallback(async (loader, recordRecent = true) => {
    controllerRef.current?.abort()
    Object.values(retryControllers.current).forEach((controller) => controller?.abort())
    Object.keys(retryIds.current).forEach((key) => { retryIds.current[key] += 1 })

    const controller = new AbortController()
    controllerRef.current = controller
    const requestId = ++requestIdRef.current
    setLoading(true)
    setForecastLoading(true)
    setAirQualityLoading(true)
    setUvLoading(true)
    setError('')
    setErrorCode('')
    setForecastError('')
    setAirQualityError('')
    setUvError('')
    try {
      const result = await loader(controller.signal)
      if (requestId !== requestIdRef.current) return false
      applyWeatherResult(result, recordRecent)
      return true
    } catch (caught) {
      if (caught.name === 'AbortError' || requestId !== requestIdRef.current) return false
      setError(caught.message || 'Weather data could not be retrieved.')
      setErrorCode(caught.code || '')
      return false
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false)
        setForecastLoading(false)
        setAirQualityLoading(false)
        setUvLoading(false)
      }
    }
  }, [applyWeatherResult])

  const loadByCity = useCallback((city) => {
    const trimmed = city.trim()
    if (!trimmed) {
      setError('Enter a city name to search.')
      return Promise.resolve(false)
    }
    return runLoad((signal) => getWeatherByCity(trimmed, signal))
  }, [runLoad])

  const loadByCoordinates = useCallback(({ lat, lon, recordRecent = true }) => (
    runLoad((signal) => getWeatherDataByCoordinates(lat, lon, signal), recordRecent)
  ), [runLoad])

  const refresh = useCallback(() => {
    if (!weather?.coordinates) return Promise.resolve(false)
    return runLoad((signal) => getWeatherDataByCoordinates(
      weather.coordinates.lat,
      weather.coordinates.lon,
      signal,
      true,
    ), false)
  }, [runLoad, weather])

  const retrySection = useCallback(async (section, request, setData, setError, setLoadingState) => {
    if (!weather?.coordinates) return
    retryControllers.current[section]?.abort()
    const controller = new AbortController()
    retryControllers.current[section] = controller
    const retryId = ++retryIds.current[section]
    const requestId = requestIdRef.current
    setLoadingState(true)
    setError('')
    try {
      const data = await request(weather.coordinates.lat, weather.coordinates.lon, controller.signal)
      if (retryId === retryIds.current[section] && requestId === requestIdRef.current) setData(data)
    } catch (caught) {
      if (caught.name !== 'AbortError' && retryId === retryIds.current[section] && requestId === requestIdRef.current) {
        setError(caught.message)
      }
    } finally {
      if (retryId === retryIds.current[section] && requestId === requestIdRef.current) setLoadingState(false)
    }
  }, [weather])

  const retryForecast = useCallback(() => (
    retrySection('forecast', getWeatherForecast, setForecast, setForecastError, setForecastLoading)
  ), [retrySection])
  const retryAirQuality = useCallback(() => (
    retrySection('airQuality', getAirQuality, setAirQuality, setAirQualityError, setAirQualityLoading)
  ), [retrySection])
  const retryUv = useCallback(() => (
    retrySection('uv', getUvIndex, setUvIndex, setUvError, setUvLoading)
  ), [retrySection])

  const clearRecentSearches = useCallback(() => setRecentSearches([]), [setRecentSearches])

  return {
    weather, forecast, airQuality, uvIndex,
    loading, forecastLoading, airQualityLoading, uvLoading,
    error, errorCode, forecastError, airQualityError, uvError,
    selectedCity, recentSearches,
    loadByCity, loadByCoordinates, refresh, retryForecast, retryAirQuality, retryUv, clearRecentSearches,
  }
}
