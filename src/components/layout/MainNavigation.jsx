import { AlertTriangle, CalendarDays, CloudSun, Map, Settings, Star } from 'lucide-react'

const items = [
  { id: 'overview', label: 'Overview', icon: CloudSun },
  { id: 'forecast', label: 'Forecast', icon: CalendarDays },
  { id: 'locations', label: 'My cities', icon: Star },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'map', label: 'Weather map', icon: Map },
  { id: 'alerts', label: 'Alerts', icon: AlertTriangle },
]

export default function MainNavigation({ active, onChange }) {
  return (
    <nav aria-label="Main navigation" className="relative z-20 border-b border-white/20 bg-white/25 backdrop-blur-md dark:border-white/10">
      <div className="mx-auto flex max-w-[1180px] gap-1 overflow-x-auto px-3 py-2 sm:px-4 md:px-6">
        {items.map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" onClick={() => onChange(id)} aria-current={active === id ? 'page' : undefined}
            className={`flex min-h-10 shrink-0 items-center gap-2 rounded-xl px-3 text-xs font-semibold transition-colors sm:px-4 sm:text-sm ${
              active === id ? 'bg-[var(--surface)] text-[var(--accent)] shadow-sm' : 'text-[var(--text-primary)]/75 hover:bg-white/25'
            }`}>
            <Icon size={16} /><span>{label}</span>
          </button>
        ))}
      </div>
    </nav>
  )
}
