import { AlertTriangle } from 'lucide-react'

export default function ErrorMessage({ message, code, onRetry }) {
  const title = code === 'MISSING_API_KEY'
    ? 'API key setup required'
    : code === 'INVALID_API_KEY'
      ? 'API key rejected'
      : code === 'ACCESS_LIMITED'
        ? 'Endpoint access limited'
        : code === 'RATE_LIMIT'
          ? 'Too many requests'
          : code === 'NOT_FOUND'
            ? 'City not found'
            : 'Unable to load weather'
  return (
    <div role="alert" className="surface mx-auto flex max-w-xl items-start gap-4 rounded-[22px] p-5 sm:p-6">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#fee9e7] text-[#b84a40]">
        <AlertTriangle size={20} />
      </span>
      <div>
        <h2 className="text-base font-bold">{title}</h2>
        <p className="mt-1 text-sm leading-6 muted">{message}</p>
        {onRetry && <button type="button" onClick={onRetry} className="mt-3 min-h-10 rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-bold text-white hover:brightness-110">Try again</button>}
      </div>
    </div>
  )
}
