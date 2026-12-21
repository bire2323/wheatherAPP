import { useEffect } from 'react'
import Header from './components/layout/Header'
import CurrentWeather from './components/weather/CurrentWeather'
import WeatherDetails from './components/weather/WeatherDetails'
import Forecast from './components/weather/Forecast'
import ErrorMessage from './components/ui/ErrorMessage'
import { LoadingSpinner } from './components/ui/LoadingSpinner'
import EmptyState from './components/ui/EmptyState'
import { useWeather } from './hooks/useWeather'
import { useLocalStorage } from './hooks/useLocalStorage'
import { getWeatherTheme } from './utils/weatherTheme'
import WeatherAtmosphere from './components/weather/WeatherAtmosphere'
import HourlyForecast from './components/weather/HourlyForecast'
import AirQuality from './components/weather/AirQuality'

function readInitialCity() {
  try {
    const value = window.localStorage.getItem('weather-last-city')
    return value ? JSON.parse(value) : 'London'
  } catch {
    return 'London'
  }
}

export default function App() {
  const [unit, setUnit] = useLocalStorage('weather-temperature-unit', 'C')
  const [theme, setTheme] = useLocalStorage('weather-theme', 'light')
  const initialCity = readInitialCity()
  const weatherState = useWeather(initialCity)
  const { loadByCity } = weatherState

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  useEffect(() => {
    loadByCity(initialCity)
  }, [initialCity, loadByCity]) // Re-run only if the initialized city or stable loader changes.
  const weatherTheme = getWeatherTheme(weatherState.weather, theme)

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
        onSearch={weatherState.loadByCity}
        onRefresh={weatherState.refresh}
      />

      <main className="relative z-10 mx-auto max-w-[1180px] px-4 py-5 md:px-6 md:py-8">
        {weatherState.loading && !weatherState.weather ? (
          <LoadingSpinner />
        ) : weatherState.error && !weatherState.weather ? (
          <ErrorMessage message={weatherState.error} code={weatherState.errorCode} onRetry={() => weatherState.loadByCity(initialCity)} />
        ) : !weatherState.weather ? (
          <EmptyState onDefault={() => weatherState.loadByCity('London')} />
        ) : (
          <div className="flex flex-col gap-5">
            {weatherState.error && <ErrorMessage message={weatherState.error} code={weatherState.errorCode} onRetry={weatherState.refresh} />}
            {weatherState.weather && (
              <>
                <CurrentWeather weather={weatherState.weather} unit={unit} lastUpdated={weatherState.lastUpdated} gradient={weatherTheme.hero} />
                <HourlyForecast forecast={weatherState.forecast} unit={unit} currentTimestamp={weatherState.weather.timestamp} />
                <WeatherDetails weather={weatherState.weather} />
                <Forecast
                  forecast={weatherState.forecast}
                  unit={unit}
                  loading={weatherState.forecastLoading}
                  error={weatherState.forecastError}
                  onRetry={weatherState.retryForecast}
                />
                <AirQuality
                  data={weatherState.airQuality}
                  error={weatherState.airQualityError}
                  loading={weatherState.airQualityLoading}
                  timezoneOffset={weatherState.weather.timezoneOffset}
                  onRetry={weatherState.retryAirQuality}
                />
              </>
            )}
          </div>
        )}
      </main>
    </div>
  )
}
