import { AlertTriangle, ExternalLink } from 'lucide-react'

export default function UnavailableFeature({ title, message, status, documentationUrl }) {
  return (
    <section className="surface mx-auto max-w-3xl rounded-[24px] p-5 sm:p-7">
      <div className="flex items-start gap-4">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-amber-100 text-amber-700">
          <AlertTriangle size={20} />
        </span>
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-amber-700">Provider access unavailable</p>
          <h2 className="mt-1 text-xl font-bold">{title}</h2>
          <p className="mt-2 text-sm leading-6 muted">{message}</p>
          {status && <p className="mt-3 inline-flex rounded-lg bg-[var(--surface-soft)] px-3 py-1.5 text-xs font-semibold muted">{status}</p>}
          {documentationUrl && (
            <a href={documentationUrl} target="_blank" rel="noreferrer"
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent)] hover:underline">
              Open provider documentation <ExternalLink size={14} />
            </a>
          )}
        </div>
      </div>
    </section>
  )
}
