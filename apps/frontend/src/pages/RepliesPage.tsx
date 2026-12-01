import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, Mail, Search } from 'lucide-react'
import { crmApi } from '../lib/api/crm'
import type { Reply, ReplyClassification } from '../types/crm'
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

export function RepliesPage() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [channelFilter, setChannelFilter] = useState('')
  const [classificationFilter, setClassificationFilter] = useState('')
  const [ackFilter, setAckFilter] = useState('')
  const [page, setPage] = useState(1)

  const repliesQuery = useQuery({
    queryKey: ['replies', { search, channelFilter, classificationFilter, ackFilter, page }],
    queryFn: () =>
      crmApi.getReplies({
        q: search || undefined,
        channel: channelFilter || undefined,
        classification: classificationFilter || undefined,
        acknowledged: ackFilter || undefined,
        page,
      }),
  })

  const ackMutation = useMutation({
    mutationFn: (id: number) => crmApi.acknowledgeReply(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['replies'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })

  const classifyMutation = useMutation({
    mutationFn: ({ id, classification }: { id: number; classification: ReplyClassification }) =>
      crmApi.updateReply(id, { classification }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['replies'] })
    },
  })

  const columns: Column<Reply>[] = [
    {
      key: 'lead',
      header: 'Lead & Campaign',
      render: (r) => (
        <div>
          <p className="font-medium text-[var(--text-main)]">{r.lead?.name || `Lead #${r.lead_id}`}</p>
          <p className="text-xs text-[var(--text-muted)]">
            {r.lead?.company} &bull; {r.campaign?.name}
          </p>
        </div>
      ),
    },
    {
      key: 'subject',
      header: 'Subject',
      render: (r) => <p className="max-w-xs truncate text-xs">{r.subject || '(No subject)'}</p>,
    },
    {
      key: 'classification',
      header: 'Classification',
      render: (r) => (
        <Select
          aria-label={`Classification for reply ${r.id}`}
          value={r.classification}
          onChange={(e) =>
            classifyMutation.mutate({
              id: r.id,
              classification: e.target.value as ReplyClassification,
            })
          }
          options={[
            { label: 'Interested', value: 'interested' },
            { label: 'Question', value: 'question' },
            { label: 'Not Interested', value: 'not_interested' },
            { label: 'Out of Office', value: 'out_of_office' },
            { label: 'Bounce', value: 'bounce' },
          ]}
          className="h-8 py-1 text-xs"
        />
      ),
    },
    {
      key: 'received_at',
      header: 'Received',
      render: (r) => (
        <span className="text-xs text-[var(--text-muted)]">
          {new Date(r.received_at).toLocaleString('en-GB')}
        </span>
      ),
    },
    {
      key: 'ack',
      header: 'Acknowledgement',
      render: (r) =>
        r.acknowledged_at ? (
          <Badge variant="success">Acknowledged</Badge>
        ) : r.escalated_at ? (
          <Badge variant="destructive">Escalated</Badge>
        ) : r.chase_sent_at ? (
          <Badge variant="warning">Chased</Badge>
        ) : (
          <Badge variant="default">Pending</Badge>
        ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) =>
        !r.acknowledged_at ? (
          <Button
            size="sm"
            variant="outline"
            isLoading={ackMutation.isPending}
            onClick={() => ackMutation.mutate(r.id)}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Acknowledge
          </Button>
        ) : (
          <span className="text-xs text-[var(--text-muted)]">Done</span>
        ),
    },
  ]

  const replies = repliesQuery.data?.data ?? []
  const meta = repliesQuery.data?.meta

  return (
    <PageContainer
      title="Replies"
      description="Reply inbox with classification, acknowledgement status, and 2h/4h SLA tracking."
    >
      <div className="grid gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search subject or lead..."
            className="pl-9"
            aria-label="Search replies"
          />
        </div>

        <Select
          aria-label="Filter by channel"
          value={channelFilter}
          onChange={(e) => {
            setChannelFilter(e.target.value)
            setPage(1)
          }}
          placeholder="All channels"
          options={[{ label: 'Email', value: 'email' }]}
        />

        <Select
          aria-label="Filter by classification"
          value={classificationFilter}
          onChange={(e) => {
            setClassificationFilter(e.target.value)
            setPage(1)
          }}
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
          onChange={(e) => {
            setAckFilter(e.target.value)
            setPage(1)
          }}
          placeholder="All acknowledgement states"
          options={[
            { label: 'Unacknowledged', value: 'unacknowledged' },
            { label: 'Acknowledged', value: 'acknowledged' },
          ]}
        />
      </div>

      {repliesQuery.isError && (
        <Alert variant="destructive" title="Failed to load replies">
          <Button size="sm" variant="outline" onClick={() => repliesQuery.refetch()}>
            Retry
          </Button>
        </Alert>
      )}

      {repliesQuery.isLoading ? (
        <LoadingState label="Loading replies..." />
      ) : replies.length === 0 ? (
        <EmptyState
          icon={Mail}
          title="No replies found"
          description="No prospect replies matched your current filters."
        />
      ) : (
        <>
          <DataTable columns={columns} data={replies} keyExtractor={(r) => r.id} />
          {meta && (
            <Pagination page={meta.current_page} totalPages={meta.last_page} onPageChange={setPage} />
          )}
        </>
      )}
    </PageContainer>
  )
}
