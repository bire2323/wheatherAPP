import { useState } from 'react'
import { CloudSun, Database, Ruler } from 'lucide-react'

export default function SettingsPage({
  unit, onUnitChange, theme, onThemeChange, windUnit, onWindUnitChange,
  distanceUnit, onDistanceUnitChange, defaultCity, onSaveDefaultCity, currentCity,
  onClearFavorites, onClearRecent, sections, onSectionChange, density, onDensityChange,
  notifications, onNotificationChange, notificationPermission, onRequestNotifications,
}) {
  const [city, setCity] = useState(defaultCity)
  const [saved, setSaved] = useState(false)

  function saveDefault(event) {
    event.preventDefault()
    const trimmed = city.trim()
    if (!trimmed) return
    onSaveDefaultCity(trimmed)
    setSaved(true)
    window.setTimeout(() => setSaved(false), 2200)
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header className="mb-2">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--accent)]">Your experience</p>
        <h2 className="mt-1 text-2xl font-bold">Settings</h2>
        <p className="mt-1 text-sm muted">Preferences are saved in this browser.</p>
      </header>

      <section className="weather-card rounded-[22px] p-5">
        <h3 className="flex items-center gap-2 font-bold"><Ruler size={18} className="text-[var(--accent)]" /> Measurements</h3>
        <Preference label="Temperature">
          <ChoiceGroup values={['C', 'F']} selected={unit} onSelect={onUnitChange} labels={{ C: '°C', F: '°F' }} />
        </Preference>
        <Preference label="Wind speed">
          <ChoiceGroup values={['km/h', 'mph', 'm/s']} selected={windUnit} onSelect={onWindUnitChange} />
        </Preference>
        <Preference label="Visibility">
          <ChoiceGroup values={['km', 'mi']} selected={distanceUnit} onSelect={onDistanceUnitChange} />
        </Preference>
      </section>

      <section className="weather-card rounded-[22px] p-5">
        <h3 className="flex items-center gap-2 font-bold"><CloudSun size={18} className="text-[var(--accent)]" /> Appearance</h3>
        <Preference label="Theme">
          <ChoiceGroup values={['light', 'dark']} selected={theme} onSelect={onThemeChange} labels={{ light: 'Light', dark: 'Dark' }} />
        </Preference>
        <Preference label="Dashboard spacing">
          <ChoiceGroup values={['comfortable', 'compact']} selected={density} onSelect={onDensityChange} labels={{ comfortable: 'Comfortable', compact: 'Compact' }} />
        </Preference>
        <div className="mt-2 border-t border-[var(--border)] pt-3">
          <p className="mb-2 text-sm font-semibold">Dashboard sections</p>
          <div className="grid gap-2 sm:grid-cols-2">
            <SectionToggle label="Weather intelligence" checked={sections.intelligence} onChange={(checked) => onSectionChange('intelligence', checked)} />
            <SectionToggle label="Weather suggestions" checked={sections.recommendations} onChange={(checked) => onSectionChange('recommendations', checked)} />
            <SectionToggle label="Air quality" checked={sections.airQuality} onChange={(checked) => onSectionChange('airQuality', checked)} />
            <SectionToggle label="UV index" checked={sections.uv} onChange={(checked) => onSectionChange('uv', checked)} />
            <SectionToggle label="Sunrise and daylight" checked={sections.sunlight} onChange={(checked) => onSectionChange('sunlight', checked)} />
          </div>
        </div>
      </section>

      <section className="weather-card rounded-[22px] p-5">
        <h3 className="font-bold">Weather notifications</h3>
        <p className="mt-1 text-sm muted">Notifications are evaluated only while this dashboard is open. Background alerts are not supported.</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <SectionToggle label="Enable forecast notifications" checked={notifications.enabled} onChange={(checked) => onNotificationChange('enabled', checked)} />
          <SectionToggle label="Rain or snow expected soon" checked={notifications.rain} onChange={(checked) => onNotificationChange('rain', checked)} />
          <SectionToggle label="Large temperature change" checked={notifications.temperatureChange} onChange={(checked) => onNotificationChange('temperatureChange', checked)} />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button type="button" onClick={onRequestNotifications} disabled={notificationPermission === 'granted' || notificationPermission === 'unsupported'}
            className="min-h-10 rounded-xl bg-[var(--accent)] px-4 text-sm font-bold text-white disabled:opacity-50">
            {notificationPermission === 'granted' ? 'Notifications allowed' : 'Enable browser permission'}
          </button>
          <span role="status" className="text-xs muted">Permission: {notificationPermission}</span>
        </div>
      </section>

      <section className="weather-card rounded-[22px] p-5">
        <h3 className="font-bold">Default city</h3>
        <p className="mt-1 text-sm muted">Choose the city to load when you next open the dashboard.</p>
        <form onSubmit={saveDefault} className="mt-3 flex flex-wrap gap-2">
          <label htmlFor="default-city" className="sr-only">Default city</label>
          <input id="default-city" value={city} onChange={(event) => setCity(event.target.value)}
            className="h-11 min-w-[180px] flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm" />
          <button type="submit" className="h-11 rounded-xl bg-[var(--accent)] px-4 text-sm font-bold text-white">Save default</button>
          {currentCity && <button type="button" onClick={() => { setCity(currentCity); onSaveDefaultCity(currentCity) }}
            className="h-11 rounded-xl border border-[var(--border)] px-4 text-sm font-semibold">Use current city</button>}
        </form>
        {saved && <p role="status" className="mt-2 text-sm text-emerald-700">Default city saved.</p>}
      </section>

      <section className="weather-card rounded-[22px] p-5">
        <h3 className="flex items-center gap-2 font-bold"><Database size={18} className="text-[var(--accent)]" /> Local data</h3>
        <p className="mt-1 text-sm muted">Clear saved preferences without affecting your weather API configuration.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={onClearFavorites} className="min-h-10 rounded-xl border border-[var(--border)] px-4 text-sm font-semibold">Clear favorite cities</button>
          <button type="button" onClick={onClearRecent} className="min-h-10 rounded-xl border border-[var(--border)] px-4 text-sm font-semibold">Clear recent searches</button>
        </div>
      </section>

      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)]/70 p-4 text-xs leading-5 muted">
        The OpenWeatherMap key is loaded through Vite. Values prefixed with <code>VITE_</code> are included in browser code; use a server-side proxy for production secrets.
      </section>
    </div>
  )
}

function Preference({ label, children }) {
  return <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] py-3 first:mt-3"><span className="text-sm muted">{label}</span>{children}</div>
}

function ChoiceGroup({ values, selected, onSelect, labels = {} }) {
  return (
    <div className="flex items-center gap-1 rounded-xl bg-[var(--surface-soft)] p-1" role="group">
      {values.map((value) => (
        <button key={value} type="button" onClick={() => onSelect(value)} aria-pressed={selected === value}
          className={`min-h-9 rounded-lg px-3 text-xs font-bold ${selected === value ? 'bg-[var(--surface)] text-[var(--accent)] shadow-sm' : 'muted'}`}>
          {labels[value] || value}
        </button>
      ))}
    </div>
  )
}

function SectionToggle({ label, checked, onChange }) {
  return (
    <label className="flex min-h-10 items-center gap-2 rounded-xl bg-[var(--surface-soft)] px-3 text-sm">
      <input type="checkbox" checked={Boolean(checked)} onChange={(event) => onChange(event.target.checked)}
        className="h-4 w-4 accent-[var(--accent)]" />
      {label}
    </label>
  )
}
