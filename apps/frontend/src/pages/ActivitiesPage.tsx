import { useState } from 'react'
import { Activity as ActivityIcon, Search } from 'lucide-react'
import { PageContainer } from '../components/layout/PageContainer'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Select'
import { EmptyState } from '../components/ui/EmptyState'
import { BackendPendingBanner } from '../components/shared/BackendPendingBanner'

export function ActivitiesPage() {
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('')

  return (
    <PageContainer
      title="Activities"
      description="Append-only timeline of notes, stage changes, emails, calls, tasks, and system events."
    >
      <BackendPendingBanner endpoint="GET / POST /api/v1/leads/{id}/activities" />

      <div className="grid gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:grid-cols-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search activity notes or lead name..."
            className="pl-9"
            aria-label="Search activities"
          />
        </div>
        <Select
          aria-label="Filter by activity type"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          placeholder="All activity types"
          options={[
            { label: 'Note', value: 'note' },
            { label: 'Stage Change', value: 'stage_change' },
            { label: 'Email', value: 'email' },
            { label: 'Call', value: 'call' },
            { label: 'Task', value: 'task' },
            { label: 'System', value: 'system' },
          ]}
        />
      </div>

      <EmptyState
        icon={ActivityIcon}
        title="No activities loaded"
        description="Activity history (type, related lead, responsible user, next action snapshot, and timestamp) will appear here once backend activity endpoints are implemented."
      />
    </PageContainer>
  )
}
