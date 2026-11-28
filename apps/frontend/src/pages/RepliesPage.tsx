import { useState } from 'react'
import { Mail, Search } from 'lucide-react'
import { PageContainer } from '../components/layout/PageContainer'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Select'
import { EmptyState } from '../components/ui/EmptyState'
import { BackendPendingBanner } from '../components/shared/BackendPendingBanner'

export function RepliesPage() {
  const [search, setSearch] = useState('')
  const [channelFilter, setChannelFilter] = useState('')
  const [classificationFilter, setClassificationFilter] = useState('')
  const [ackFilter, setAckFilter] = useState('')

  return (
    <PageContainer
      title="Replies"
      description="Reply inbox with classification, acknowledgement status, and 2h/4h SLA tracking."
    >
      <BackendPendingBanner endpoint="GET / POST / PATCH /api/v1/replies" />

      <div className="grid gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search subject or lead..."
            className="pl-9"
            aria-label="Search replies"
          />
        </div>

        <Select
          aria-label="Filter by channel"
          value={channelFilter}
          onChange={(e) => setChannelFilter(e.target.value)}
          placeholder="All channels"
          options={[{ label: 'Email', value: 'email' }]}
        />

        <Select
          aria-label="Filter by classification"
          value={classificationFilter}
          onChange={(e) => setClassificationFilter(e.target.value)}
          placeholder="All classifications"
          options={[
            { label: 'Interested', value: 'interested' },
            { label: 'Question', value: 'question' },
            { label: 'Not Interested', value: 'not_interested' },
            { label: 'Out of Office', value: 'out_of_office' },
            { label: 'Bounce', value: 'bounce' },
          ]}
        />

        <Select
          aria-label="Filter by acknowledgement"
          value={ackFilter}
          onChange={(e) => setAckFilter(e.target.value)}
          placeholder="All acknowledgement states"
          options={[
            { label: 'Unacknowledged', value: 'unacknowledged' },
            { label: 'Acknowledged', value: 'acknowledged' },
          ]}
        />
      </div>

      <EmptyState
        icon={Mail}
        title="No replies loaded"
        description="Prospect replies (lead, campaign, channel, classification, received date, and acknowledgement status) will appear here once /api/v1/replies is implemented."
      />
    </PageContainer>
  )
}
