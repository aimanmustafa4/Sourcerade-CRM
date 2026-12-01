import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Activity as ActivityIcon, Search } from 'lucide-react'
import { crmApi } from '../lib/api/crm'
import type { Activity } from '../types/crm'
import { PageContainer } from '../components/layout/PageContainer'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Select'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { DataTable, type Column } from '../components/ui/DataTable'
import { Pagination } from '../components/ui/Pagination'
import { EmptyState } from '../components/ui/EmptyState'
import { LoadingState } from '../components/ui/LoadingState'
import { Alert } from '../components/ui/Alert'

export function ActivitiesPage() {
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [page, setPage] = useState(1)

  const activitiesQuery = useQuery({
    queryKey: ['activities', { search, typeFilter, page }],
    queryFn: () =>
      crmApi.getActivities({
        q: search || undefined,
        type: typeFilter || undefined,
        page,
      }),
  })

  const columns: Column<Activity>[] = [
    {
      key: 'type',
      header: 'Type',
      render: (a) => <Badge variant="secondary">{a.type}</Badge>,
    },
    {
      key: 'lead',
      header: 'Lead',
      render: (a) => (
        <div>
          <p className="font-medium text-[var(--text-main)]">{a.lead?.name || `Lead #${a.lead_id}`}</p>
          {a.lead?.company && (
            <p className="text-xs text-[var(--text-muted)]">{a.lead.company}</p>
          )}
        </div>
      ),
    },
    {
      key: 'body',
      header: 'Details',
      render: (a) => <p className="max-w-md text-xs text-[var(--text-main)]">{a.body}</p>,
    },
    {
      key: 'user',
      header: 'User',
      render: (a) => <span className="text-xs">{a.user?.name || 'System'}</span>,
    },
    {
      key: 'created_at',
      header: 'Date',
      render: (a) => (
        <span className="text-xs text-[var(--text-muted)]">
          {new Date(a.created_at).toLocaleString('en-GB')}
        </span>
      ),
    },
  ]

  const activities = activitiesQuery.data?.data ?? []
  const meta = activitiesQuery.data?.meta

  return (
    <PageContainer
      title="Activities"
      description="Append-only timeline of notes, stage changes, emails, calls, tasks, and system events."
    >
      <div className="grid gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:grid-cols-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search activity notes or lead name..."
            className="pl-9"
            aria-label="Search activities"
          />
        </div>
        <Select
          aria-label="Filter by activity type"
          value={typeFilter}
          onChange={(e) => {
            setTypeFilter(e.target.value)
            setPage(1)
          }}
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

      {activitiesQuery.isError && (
        <Alert variant="destructive" title="Failed to load activities">
          <Button size="sm" variant="outline" onClick={() => activitiesQuery.refetch()}>
            Retry
          </Button>
        </Alert>
      )}

      {activitiesQuery.isLoading ? (
        <LoadingState label="Loading activities..." />
      ) : activities.length === 0 ? (
        <EmptyState
          icon={ActivityIcon}
          title="No activities found"
          description="No timeline entries matched your current filter."
        />
      ) : (
        <>
          <DataTable columns={columns} data={activities} keyExtractor={(a) => a.id} />
          {meta && (
            <Pagination page={meta.current_page} totalPages={meta.last_page} onPageChange={setPage} />
          )}
        </>
      )}
    </PageContainer>
  )
}
