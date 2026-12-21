import { useState } from 'react'
import { CloudSun, MapPin, Moon, RefreshCw, Search, Sun, X } from 'lucide-react'

export default function Header({
  selectedCity, unit, onUnitChange, theme, onThemeChange, loading, onSearch, onRefresh,
}) {
  const [query, setQuery] = useState('')

  function submit(event) {
    event.preventDefault()
    if (!query.trim()) return onSearch('')
    onSearch(query.trim())
  }

  return (
    <header className="sticky top-0 z-30 border-b border-white/20 bg-white/75 backdrop-blur-xl dark:border-white/10"
      style={{ backgroundColor: 'color-mix(in srgb, var(--surface) 86%, transparent)' }}>
      <div className="mx-auto flex max-w-[1180px] flex-wrap items-center gap-2 px-3 py-3 sm:gap-3 sm:px-4 md:flex-nowrap md:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-2 md:min-w-[210px] md:flex-none md:gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] sm:h-10 sm:w-10 md:h-11 md:w-11 md:rounded-2xl">
            <CloudSun size={23} strokeWidth={2} />
          </span>
          <div className="min-w-0">
            <h1 className="whitespace-nowrap text-sm font-bold leading-tight sm:text-[15px]" style={{ color: 'var(--text-primary)' }}>
              <span className="sm:hidden">Weather</span><span className="hidden sm:inline">Weather Dashboard</span>
            </h1>
            <p className="mt-0.5 flex max-w-[116px] items-center gap-1 truncate text-[10px] muted sm:max-w-[170px] sm:text-xs">
              <MapPin size={11} className="shrink-0" /> {selectedCity || 'Choose a city'}
            </p>
          </div>
        </div>

        <form onSubmit={submit} className="order-3 flex w-full items-center gap-2 md:order-none md:mx-auto md:max-w-[470px] md:flex-1" role="search">
          <label htmlFor="city-search" className="sr-only">Search city</label>
          <div className="relative w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 muted" size={17} />
            <input
              id="city-search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search city..."
              className="h-10 w-full rounded-xl border border-[var(--border)] pl-10 pr-10 text-sm sm:h-11"
              style={{ background: 'var(--surface-soft)', color: 'var(--text-primary)' }}
            />
            {query && (
              <button type="button" aria-label="Clear search" onClick={() => setQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 muted">
                <X size={16} />
              </button>
            )}
          </div>
          <button type="submit" disabled={loading} aria-label="Search"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[var(--accent)] text-white shadow-sm sm:h-11 sm:w-11">
            <Search size={18} />
          </button>
        </form>

        <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2 md:ml-0">
          <div className="flex h-9 items-center rounded-lg border border-[var(--border)] p-1 sm:h-10" style={{ background: 'var(--surface-soft)' }} aria-label="Temperature unit">
            {['C', 'F'].map((value) => (
              <button key={value} type="button" onClick={() => onUnitChange(value)} aria-pressed={unit === value}
                className={`h-7 rounded-md px-2 text-[11px] font-bold sm:h-8 sm:px-2.5 sm:text-xs ${unit === value ? 'bg-[var(--surface)] text-[var(--accent)] shadow-sm' : 'muted'}`}>
                °{value}
              </button>
            ))}
          </div>
          <button type="button" onClick={() => onThemeChange(theme === 'light' ? 'dark' : 'light')}
            className="grid h-9 w-9 place-items-center rounded-lg border border-[var(--border)] sm:h-10 sm:w-10"
            style={{ background: 'var(--surface)' }} aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}>
            {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
          </button>
          <button type="button" onClick={onRefresh} disabled={loading} aria-label="Refresh weather"
            className="grid h-9 w-9 place-items-center rounded-lg text-white bg-[var(--accent)] sm:h-10 sm:w-10">
            <RefreshCw size={17} className={loading ? 'spinner' : ''} />
          </button>
        </div>
      </div>
    </header>
  )
}
