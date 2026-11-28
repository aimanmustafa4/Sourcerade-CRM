import { Spinner } from './Spinner'

export function LoadingState({ label = 'Loading...' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-14 text-[var(--text-muted)]">
      <Spinner size="lg" className="text-[#8B5CF6]" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  )
}
