import { useCallback, useEffect, useRef, useState } from 'react'
import Header from './components/layout/Header'
import MainNavigation from './components/layout/MainNavigation'
import CurrentWeather from './components/weather/CurrentWeather'
import WeatherDetails from './components/weather/WeatherDetails'
import Forecast from './components/weather/Forecast'
import HourlyForecast from './components/weather/HourlyForecast'
import AirQuality from './components/weather/AirQuality'
import UvIndex from './components/weather/UvIndex'
import WeatherRecommendations from './components/weather/WeatherRecommendations'
import LocationsPage from './components/locations/LocationsPage'
import SettingsPage from './components/settings/SettingsPage'
import ErrorMessage from './components/ui/ErrorMessage'
import { LoadingSpinner } from './components/ui/LoadingSpinner'
import EmptyState from './components/ui/EmptyState'
import UnavailableFeature from './components/ui/UnavailableFeature'
import { useWeather } from './hooks/useWeather'
import { useLocalStorage } from './hooks/useLocalStorage'
import { getWeatherTheme } from './utils/weatherTheme'
import { getLocationId } from './utils/location'
import { reverseGeocodeCity } from './services/weatherService'
import WeatherAtmosphere from './components/weather/WeatherAtmosphere'
import WeatherIntelligence from './components/weather/WeatherIntelligence'
import ForecastAnalytics from './components/weather/ForecastAnalytics'
import Sunlight from './components/weather/Sunlight'
import { getWeatherNotifications } from './utils/weatherIntelligence'

const DEFAULT_SECTIONS = { intelligence: true, recommendations: true, airQuality: true, uv: true, sunlight: true }
const DEFAULT_NOTIFICATIONS = { enabled: false, rain: false, temperatureChange: false }

function readInitialCity() {
  try {
    for (const key of ['weather-default-city', 'weather-last-city']) {
      const value = window.localStorage.getItem(key)
      if (!value) continue
      const city = JSON.parse(value)
      if (typeof city === 'string' && city.trim()) return city
    }
  } catch {
    return 'London'
  }
  return 'London'
}

export default function App() {
  const [initialCity] = useState(readInitialCity)
  const [unit, setUnit] = useLocalStorage('weather-temperature-unit', 'C')
  const [windUnit, setWindUnit] = useLocalStorage('weather-wind-unit', 'km/h')
  const [distanceUnit, setDistanceUnit] = useLocalStorage('weather-distance-unit', 'km')
  const [theme, setTheme] = useLocalStorage('weather-theme', 'light')
  const [defaultCity, setDefaultCity] = useLocalStorage('weather-default-city', '')
  const [storedFavorites, setStoredFavorites] = useLocalStorage('weather-favorite-cities', [])
  const [storedSections, setStoredSections] = useLocalStorage('weather-dashboard-sections', DEFAULT_SECTIONS)
  const [density, setDensity] = useLocalStorage('weather-dashboard-density', 'comfortable')
  const [storedNotifications, setStoredNotifications] = useLocalStorage('weather-notification-preferences', DEFAULT_NOTIFICATIONS)
  const [notificationHistory, setNotificationHistory] = useLocalStorage('weather-notification-history', [])
  const [activeView, setActiveView] = useState('overview')
  const [locationLoading, setLocationLoading] = useState(false)
  const [locationError, setLocationError] = useState('')
  const [notificationPermission, setNotificationPermission] = useState(() => (
    'Notification' in window ? Notification.permission : 'unsupported'
  ))
  const weatherState = useWeather(initialCity)
  const loadByCity = weatherState.loadByCity
  const loadByCoordinates = weatherState.loadByCoordinates
  const refreshWeather = weatherState.refresh
  const clearRecentSearches = weatherState.clearRecentSearches
  const sections = { ...DEFAULT_SECTIONS, ...(storedSections && typeof storedSections === 'object' ? storedSections : {}) }
  const notifications = { ...DEFAULT_NOTIFICATIONS, ...(storedNotifications && typeof storedNotifications === 'object' && !Array.isArray(storedNotifications) ? storedNotifications : {}) }
  const notificationIdsRef = useRef(new Set())

  const favorites = Array.isArray(storedFavorites) ? storedFavorites : []
  const recentSearches = Array.isArray(weatherState.recentSearches) ? weatherState.recentSearches : []
  const currentLocation = weatherState.weather
    ? { ...weatherState.weather.coordinates, city: weatherState.weather.city, country: weatherState.weather.country }
    : null
  const favoriteId = currentLocation ? getLocationId(currentLocation) : null
  const isFavorite = Boolean(favoriteId && favorites.some((item) => item?.id === favoriteId))

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  useEffect(() => {
    loadByCity(initialCity)
  }, [initialCity, loadByCity])

  useEffect(() => {
    const preferences = { ...DEFAULT_NOTIFICATIONS, ...(storedNotifications && typeof storedNotifications === 'object' && !Array.isArray(storedNotifications) ? storedNotifications : {}) }
    if (notificationPermission !== 'granted' || !preferences.enabled || !weatherState.weather || !weatherState.forecast) return
    const history = Array.isArray(notificationHistory) ? notificationHistory : []
    const alreadySent = new Set([...history, ...notificationIdsRef.current])
    const newlySent = []
    getWeatherNotifications({
      weather: weatherState.weather,
      forecast: weatherState.forecast,
      preferences,
      unit,
    }).forEach((item) => {
      if (alreadySent.has(item.id)) return
      try {
        new Notification(item.title, { body: item.body, tag: item.id })
        notificationIdsRef.current.add(item.id)
        newlySent.push(item.id)
      } catch (error) {
        console.warn('[weather-notification] notification could not be displayed', {
          message: error instanceof Error ? error.message : 'Browser notification failed.',
        })
        setNotificationPermission('error')
      }
    })
    if (newlySent.length) setNotificationHistory((previous) => [
      ...(Array.isArray(previous) ? previous : []),
      ...newlySent,
    ].slice(-30))
  }, [notificationPermission, storedNotifications, weatherState.weather, weatherState.forecast, notificationHistory, setNotificationHistory, unit])

  const weatherTheme = getWeatherTheme(weatherState.weather, theme)

  const searchCity = useCallback(async (city) => {
    const loaded = await loadByCity(city)
    if (loaded) setActiveView('overview')
    return loaded
  }, [loadByCity])

  const selectLocation = useCallback(async (location) => {
    const loaded = await loadByCoordinates({ ...location, recordRecent: false })
    if (loaded) setActiveView('overview')
    return loaded
  }, [loadByCoordinates])

  const toggleFavorite = useCallback((location) => {
    if (!location) return
    const id = getLocationId(location)
    const saved = {
      id,
      lat: location.lat ?? location.coordinates?.lat,
      lon: location.lon ?? location.coordinates?.lon,
      city: location.city,
      country: location.country,
    }
    setStoredFavorites((previous) => {
      const entries = Array.isArray(previous) ? previous : []
      return entries.some((item) => item?.id === id)
        ? entries.filter((item) => item?.id !== id)
        : [saved, ...entries]
    })
  }, [setStoredFavorites])

  const changeSectionPreference = useCallback((section, enabled) => {
    setStoredSections((previous) => ({ ...DEFAULT_SECTIONS, ...(previous || {}), [section]: enabled }))
  }, [setStoredSections])

  const changeNotificationPreference = useCallback((preference, enabled) => {
    setStoredNotifications((previous) => ({ ...DEFAULT_NOTIFICATIONS, ...(previous || {}), [preference]: enabled }))
  }, [setStoredNotifications])

  const requestNotificationPermission = useCallback(async () => {
    if (!('Notification' in window)) {
      setNotificationPermission('unsupported')
      return
    }
    try {
      setNotificationPermission(await Notification.requestPermission())
    } catch (error) {
      console.warn('[weather-notification] permission request failed', {
        message: error instanceof Error ? error.message : 'Browser permission request failed.',
      })
      setNotificationPermission('error')
    }
  }, [])

  const useCurrentLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setLocationError('This browser does not support location services. You can still search for a city.')
      return
    }
    setLocationLoading(true)
    setLocationError('')
    navigator.geolocation.getCurrentPosition(async ({ coords }) => {
      try {
        const place = await reverseGeocodeCity(coords.latitude, coords.longitude)
        const loaded = await loadByCoordinates({
          lat: coords.latitude,
          lon: coords.longitude,
          recordRecent: false,
        })
        if (loaded) {
          setLocationError('')
          setActiveView('overview')
        } else {
          setLocationError('Weather for your current location could not be loaded. You can search for a city instead.')
        }
        if (!place) setLocationError('Location was found, but a city name could not be resolved.')
      } catch (caught) {
        setLocationError(caught.message || 'Your location could not be resolved. You can search for a city instead.')
      } finally {
        setLocationLoading(false)
      }
    }, (caught) => {
      const message = caught.code === 1
        ? 'Location permission was denied. You can continue by searching for a city.'
        : caught.code === 3
          ? 'The location request timed out. Please try again or search for a city.'
          : 'Your location is unavailable. You can continue by searching for a city.'
      setLocationError(message)
      setLocationLoading(false)
    }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 })
  }, [loadByCoordinates])

  function clearFavorites() {
    if (window.confirm('Remove all saved cities from this browser?')) setStoredFavorites([])
  }

  return (
    <div className="relative min-h-screen overflow-hidden transition-colors duration-500"
      style={{ background: weatherState.weather ? weatherTheme.background : 'var(--canvas)', color: 'var(--text-primary)' }}>
      {weatherState.weather && (
        <>
          <WeatherAtmosphere type={weatherTheme.label} />
          <div className="pointer-events-none absolute -right-24 top-24 h-80 w-80 rounded-full blur-3xl"
            style={{ background: weatherTheme.glow }} />
          <div className="pointer-events-none absolute left-[8%] top-52 h-32 w-32 rounded-full bg-white/10 blur-3xl" />
        </>
      )}
      <Header
        selectedCity={weatherState.selectedCity}
        unit={unit}
        onUnitChange={setUnit}
        theme={theme}
        onThemeChange={setTheme}
        loading={weatherState.loading}
        onSearch={searchCity}
        onRefresh={refreshWeather}
      />
      <MainNavigation active={activeView} onChange={setActiveView} />

      <main className="relative z-10 mx-auto max-w-[1180px] px-4 py-5 md:px-6 md:py-8">
        {locationError && (
          <div role="alert" className="surface mb-5 rounded-2xl p-4 text-sm">
            {locationError}
          </div>
        )}

        {activeView === 'locations' ? (
          <LocationsPage
            favorites={favorites}
            recentSearches={recentSearches}
            currentWeather={weatherState.weather}
            unit={unit}
            windUnit={windUnit}
            onSelect={selectLocation}
            onToggleFavorite={toggleFavorite}
            onClearRecent={clearRecentSearches}
            onLocate={useCurrentLocation}
          />
        ) : activeView === 'settings' ? (
          <SettingsPage
            unit={unit}
            onUnitChange={setUnit}
            theme={theme}
            onThemeChange={setTheme}
            windUnit={windUnit}
            onWindUnitChange={setWindUnit}
            distanceUnit={distanceUnit}
            onDistanceUnitChange={setDistanceUnit}
            defaultCity={defaultCity || weatherState.selectedCity || initialCity}
            currentCity={weatherState.selectedCity}
            onSaveDefaultCity={setDefaultCity}
            onClearFavorites={clearFavorites}
            onClearRecent={clearRecentSearches}
            sections={sections}
            onSectionChange={changeSectionPreference}
            density={density}
            onDensityChange={setDensity}
            notifications={notifications}
            onNotificationChange={changeNotificationPreference}
            notificationPermission={notificationPermission}
            onRequestNotifications={requestNotificationPermission}
          />
        ) : activeView === 'forecast' ? (
          weatherState.weather ? (
            <ForecastAnalytics
              forecast={weatherState.forecast}
              weather={weatherState.weather}
              unit={unit}
              windUnit={windUnit}
              uvIndex={weatherState.uvIndex}
              loading={weatherState.forecastLoading && !weatherState.forecast}
              error={weatherState.forecastError}
              onRetry={weatherState.retryForecast}
            />
          ) : weatherState.loading ? <LoadingSpinner /> : (
            <ErrorMessage message={weatherState.error || 'Weather forecast is unavailable.'} code={weatherState.errorCode} onRetry={() => searchCity(initialCity)} />
          )
        ) : activeView === 'map' ? (
          <UnavailableFeature
            title="Weather map unavailable"
            message="OpenWeatherMap Weather Maps 2.0 returned HTTP 401 for its temperature, precipitation, cloud, and wind tile endpoints, while the configured key works for current weather, forecasts, and air quality. No tiles or decorative map are shown. Check whether Weather Maps access is enabled for this API account before retrying."
            status="Tile access check: HTTP 401"
            documentationUrl="https://openweathermap.org/api/weather-map-2"
          />
        ) : activeView === 'alerts' ? (
          <UnavailableFeature
            title="Official weather alerts unavailable"
            message="The configured service does not provide verified government alerts through the currently enabled endpoints. OpenWeatherMap documents government alerts in One Call API, which requires a separate subscription. No alerts are inferred from ordinary weather conditions."
            status="One Call API subscription not verified"
            documentationUrl="https://openweathermap.org/api/one-call-3"
          />
        ) : weatherState.loading && !weatherState.weather ? (
          <LoadingSpinner />
        ) : weatherState.error && !weatherState.weather ? (
          <ErrorMessage message={weatherState.error} code={weatherState.errorCode} onRetry={() => searchCity(initialCity)} />
        ) : !weatherState.weather ? (
          <EmptyState onDefault={() => searchCity('London')} />
        ) : (
          <div className={`flex flex-col ${density === 'compact' ? 'gap-3' : 'gap-5'}`}>
            {weatherState.error && <ErrorMessage message={weatherState.error} code={weatherState.errorCode} onRetry={weatherState.refresh} />}
            <CurrentWeather
              weather={weatherState.weather}
              unit={unit}
              windUnit={windUnit}
              currentError={weatherState.error}
              gradient={weatherTheme.hero}
              isFavorite={isFavorite}
              onToggleFavorite={() => toggleFavorite(currentLocation)}
            />
            {sections.intelligence && (
              <WeatherIntelligence
                weather={weatherState.weather}
                forecast={weatherState.forecast}
                airQuality={weatherState.airQuality}
                uvIndex={weatherState.uvIndex}
                unit={unit}
                windUnit={windUnit}
                currentError={weatherState.error}
                forecastError={weatherState.forecastError}
              />
            )}
            <HourlyForecast forecast={weatherState.forecast} unit={unit} windUnit={windUnit} current={weatherState.weather} />
            <WeatherDetails weather={weatherState.weather} windUnit={windUnit} distanceUnit={distanceUnit} />
            {sections.sunlight && <Sunlight weather={weatherState.weather} />}
            <Forecast
              forecast={weatherState.forecast}
              unit={unit}
              windUnit={windUnit}
              loading={weatherState.forecastLoading}
              error={weatherState.forecastError}
              onRetry={weatherState.retryForecast}
            />
            {(sections.airQuality || sections.uv) && (
              <div className="grid gap-5 lg:grid-cols-2">
                {sections.airQuality && <AirQuality
                  data={weatherState.airQuality}
                  error={weatherState.airQualityError}
                  loading={weatherState.airQualityLoading}
                  timezoneOffset={weatherState.weather.timezoneOffset}
                  timezoneName={weatherState.weather.timezoneName}
                  onRetry={weatherState.retryAirQuality}
                />}
                {sections.uv && <UvIndex
                  data={weatherState.uvIndex}
                  error={weatherState.uvError}
                  loading={weatherState.uvLoading}
                  timezoneOffset={weatherState.weather.timezoneOffset}
                  timezoneName={weatherState.weather.timezoneName}
                  onRetry={weatherState.retryUv}
                />}
              </div>
            )}
            {sections.recommendations && <WeatherRecommendations
              weather={weatherState.weather}
              forecast={weatherState.forecast}
              uvIndex={weatherState.uvIndex}
              windUnit={windUnit}
            />}
          </div>
        )}

        {locationLoading && <p role="status" className="mt-4 text-center text-sm muted">Resolving your current location…</p>}
      </main>
    </div>
  )
}
