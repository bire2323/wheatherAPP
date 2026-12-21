export default function WeatherDetailCard({ icon: Icon, label, value, rotation }) {
  return (
    <article className="weather-card flex min-h-[105px] items-center gap-3 rounded-[20px] px-3 py-4 transition-all sm:gap-4 sm:px-5">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[14px] bg-[var(--accent-soft)] text-[var(--accent)] sm:h-11 sm:w-11">
        <Icon size={19} strokeWidth={1.8} style={typeof rotation === 'number' ? { transform: `rotate(${rotation}deg)` } : undefined} />
      </span>
      <div className="min-w-0">
        <p className="truncate text-[11px] font-semibold uppercase tracking-wide muted">{label}</p>
        <p className="mt-1 truncate text-base font-bold sm:text-lg" style={{ color: 'var(--text-primary)' }}>{value}</p>
      </div>
    </article>
  )
}
