export function LoadingSpinner({ label = 'Loading weather' }) {
  return (
    <div role="status" aria-live="polite" className="space-y-5">
      <div className="skeleton h-[330px] rounded-[28px] md:h-[350px]" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="skeleton h-[112px] rounded-2xl" />
        ))}
      </div>
      <p className="text-center text-sm muted">{label}</p>
    </div>
  )
}
