import { Bell } from 'lucide-react'
import { Dropdown } from '../ui/Dropdown'

export function NotificationDropdown() {
  return (
    <Dropdown
      trigger={
        <button
          type="button"
          aria-label="Notifications"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-main)] cursor-pointer"
        >
          <Bell className="h-4 w-4" />
        </button>
      }
    >
      <div className="px-3 py-2 border-b border-[var(--border-subtle)]">
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Notifications
        </p>
      </div>
      <div className="px-3 py-4 text-center text-xs text-[var(--text-muted)]">
        No live notifications yet. Reply chase &amp; overdue alerts require backend notification endpoints.
      </div>
    </Dropdown>
  )
}
