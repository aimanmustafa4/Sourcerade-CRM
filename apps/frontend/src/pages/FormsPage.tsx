import { useState } from 'react'
import { FileSpreadsheet, Search } from 'lucide-react'
import { PageContainer } from '../components/layout/PageContainer'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Select'
import { EmptyState } from '../components/ui/EmptyState'
import { BackendPendingBanner } from '../components/shared/BackendPendingBanner'

export function FormsPage() {
  const [search, setSearch] = useState('')
  const [depositFilter, setDepositFilter] = useState('')

  return (
    <PageContainer
      title="Form Submissions"
      description="Client role requirements, deposit status (£20 pilot deposit), and CV delivery counts."
    >
      <BackendPendingBanner endpoint="GET / PATCH /api/v1/form-submissions" />

      <div className="grid gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:grid-cols-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search role, location, or work email..."
            className="pl-9"
            aria-label="Search form submissions"
          />
        </div>
        <Select
          aria-label="Filter by deposit status"
          value={depositFilter}
          onChange={(e) => setDepositFilter(e.target.value)}
          placeholder="All deposit statuses"
          options={[
            { label: 'Not Requested', value: 'not_requested' },
            { label: 'Requested (£20)', value: 'requested' },
            { label: 'Paid (£20)', value: 'paid' },
          ]}
        />
      </div>

      <EmptyState
        icon={FileSpreadsheet}
        title="No form submissions loaded"
        description="Submissions linked to leads and campaigns (role, headcount, location, must-haves, deposit status, and CV counts) will display here once /api/v1/form-submissions is implemented."
      />
    </PageContainer>
  )
}
