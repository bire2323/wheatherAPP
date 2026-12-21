import assert from 'node:assert/strict'
import test from 'node:test'
import tzLookup from 'tz-lookup'
import { formatLocalTime } from '../src/utils/dateFormatting.js'
import { formatWindSpeed } from '../src/utils/measurementFormatting.js'
import { formatTemperature, formatTemperatureDelta } from '../src/utils/temperature.js'
import { getLocalParts, groupForecastByDay } from '../src/utils/weatherHelpers.js'
import {
  analyzeForecast,
  buildWeatherSummary,
  getNext24HourEntries,
  getSolarSummary,
  getWeatherNotifications,
} from '../src/utils/weatherIntelligence.js'

const now = Date.parse('2026-12-21T12:00:00Z') / 1000

test('local forecast dates and times follow IANA daylight-saving transitions', () => {
  const before = Date.parse('2026-03-08T06:30:00Z') / 1000
  const after = Date.parse('2026-03-08T07:30:00Z') / 1000

  assert.equal(formatLocalTime(before, 0, 'America/New_York'), '1:30 AM')
  assert.equal(formatLocalTime(after, 0, 'America/New_York'), '3:30 AM')
  assert.equal(getLocalParts(before, 0, 'America/New_York').dateKey, '2026-03-08')
  assert.equal(getLocalParts(after, 0, 'America/New_York').dateKey, '2026-03-08')
  assert.equal(tzLookup(40.7128, -74.006), 'America/New_York')
})

test('forecast analysis uses real 24-hour values and keeps precipitation separate', () => {
  const entries = [
    { timestamp: now + 3600, temperature: 10, feelsLike: 9, windSpeed: 2, precipitationProbability: 0.7, rainVolumeMm: 1.2 },
    { timestamp: now + 24 * 3600, temperature: 14, windSpeed: 5, precipitationProbability: 0.2, rainVolumeMm: null },
    { timestamp: now + 25 * 3600, temperature: 40, windSpeed: 20 },
  ]
  const next = getNext24HourEntries(entries, now)
  const analysis = analyzeForecast(entries, 0, now, 'Etc/UTC')

  assert.equal(next.length, 2)
  assert.equal(analysis.temperatureChange, 4)
  assert.equal(analysis.windChange, 3)
  assert.equal(analysis.precipitation.timestamp, entries[0].timestamp)
  assert.equal(analysis.precipitation.precipitationProbability, 0.7)
  assert.equal(analysis.precipitation.rainVolumeMm, 1.2)
})

test('summary omits unsupported conditions and describes actual supplied measurements', () => {
  const weather = { description: 'light rain', temperature: 10, timezoneOffset: 0 }
  const noForecastReadings = [{ timestamp: now + 3600 }]
  const incompleteSummary = buildWeatherSummary({
    weather,
    forecast: { entries: noForecastReadings, timezoneOffset: 0 },
    now,
  })
  assert.equal(incompleteSummary.length, 1)

  const summary = buildWeatherSummary({
    weather,
    forecast: {
      timezoneOffset: 0,
      entries: [
        { timestamp: now + 3600, temperature: 10, precipitationProbability: 0.8, rainVolumeMm: 2 },
        { timestamp: now + 7200, temperature: 14, precipitationProbability: 0.1, windSpeed: 4 },
      ],
    },
    airQuality: { index: 2 },
    uvIndex: { value: 4 },
    unit: 'F',
    now,
  })

  assert.match(summary[0], /50°F/)
  assert.ok(summary.some((line) => /rise/.test(line)))
  assert.ok(summary.some((line) => /80% probability/.test(line)))
  assert.ok(summary.some((line) => /Air quality is fair/.test(line)))
  assert.ok(summary.some((line) => /UV index is moderate/.test(line)))
})

test('missing daily temperatures remain unavailable rather than becoming zero or infinity', () => {
  const [day] = groupForecastByDay([{ timestamp: now, temperature: null }], 0, 'Etc/UTC')
  assert.equal(day.minTemp, null)
  assert.equal(day.maxTemp, null)
})

test('solar calculations use provider timestamps and stop claiming events after sunset', () => {
  const sunrise = now + 6 * 3600
  const sunset = now + 18 * 3600
  assert.equal(getSolarSummary(sunrise, sunset, now).secondsOfDaylight, 12 * 3600)
  assert.equal(getSolarSummary(sunrise, sunset, now).nextEvent.label, 'Sunrise')
  assert.equal(getSolarSummary(sunrise, sunset, sunset + 60).nextEvent, null)
})

test('unit conversion is consistent and notifications require opted-in preferences', () => {
  assert.equal(formatTemperature(0, 'F'), '32°')
  assert.equal(formatTemperatureDelta(5, 'F'), '+9°F')
  assert.equal(formatWindSpeed(1, 'mph'), '2 mph')
  assert.deepEqual(getWeatherNotifications({
    weather: { city: 'Test' },
    forecast: { entries: [{ timestamp: now + 3600, precipitationProbability: 0.9 }] },
    preferences: { enabled: false, rain: true },
    now,
  }), [])
})

test('enabled precipitation notifications use the forecast timezone and stable event identity', () => {
  const timestamp = now + 3600
  const weather = { city: 'New York', coordinates: { lat: 40.7, lon: -74 }, timezoneName: 'America/New_York' }
  const forecast = {
    timezoneOffset: -18000,
    timezoneName: 'America/New_York',
    entries: [{ timestamp, precipitationProbability: 0.8 }],
  }
  const options = { weather, forecast, preferences: { enabled: true, rain: true }, now }
  const [notification] = getWeatherNotifications(options)

  assert.equal(notification.id, `precipitation:40.7--74:${timestamp}`)
  assert.match(notification.body, /local time/)
})
