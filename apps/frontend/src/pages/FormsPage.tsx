import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { FileSpreadsheet, Search } from 'lucide-react'
import { ApiError } from '../lib/api/client'
import { crmApi } from '../lib/api/crm'
import type { DepositStatus, FormSubmission } from '../types/crm'
import { PageContainer } from '../components/layout/PageContainer'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Select'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { Modal } from '../components/ui/Modal'
import { DataTable, type Column } from '../components/ui/DataTable'
import { Pagination } from '../components/ui/Pagination'
import { EmptyState } from '../components/ui/EmptyState'
import { LoadingState } from '../components/ui/LoadingState'
import { Alert } from '../components/ui/Alert'

export function FormsPage() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [depositFilter, setDepositFilter] = useState('')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<FormSubmission | null>(null)
  const [depositStatus, setDepositStatus] = useState<DepositStatus>('not_requested')
  const [depositAmount, setDepositAmount] = useState('')
  const [cvsSourced, setCvsSourced] = useState(0)
  const [cvsDelivered, setCvsDelivered] = useState(0)
  const [updateError, setUpdateError] = useState<string | null>(null)

  const submissionsQuery = useQuery({
    queryKey: ['form-submissions', { search, depositFilter, page }],
    queryFn: () =>
      crmApi.getFormSubmissions({
        q: search || undefined,
        deposit_status: depositFilter || undefined,
        page,
      }),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Record<string, unknown> }) =>
      crmApi.updateFormSubmission(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['form-submissions'] })
      setSelected(null)
    },
    onError: (err) => {
      setUpdateError(err instanceof ApiError ? err.message : 'Failed to update submission.')
    },
  })

  const openDetail = (sub: FormSubmission) => {
    setSelected(sub)
    setDepositStatus(sub.deposit_status)
    setDepositAmount(sub.deposit_amount ?? '')
    setCvsSourced(sub.cvs_sourced)
    setCvsDelivered(sub.cvs_delivered)
    setUpdateError(null)
  }

  const columns: Column<FormSubmission>[] = [
    {
      key: 'lead',
      header: 'Lead & Campaign',
      render: (s) => (
        <div>
          <p className="font-medium text-[var(--text-main)]">{s.lead?.name || `Lead #${s.lead_id}`}</p>
          <p className="text-xs text-[var(--text-muted)]">
            {s.lead?.company} &bull; {s.campaign?.name}
          </p>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role & Location',
      render: (s) => (
        <div className="text-xs">
          <p className="font-medium text-[var(--text-main)]">
            {s.role} (&times;{s.headcount})
          </p>
          <p className="text-[var(--text-muted)]">{s.location}</p>
        </div>
      ),
    },
    {
      key: 'deposit',
      header: 'Deposit',
      render: (s) => (
        <Badge
          variant={
            s.deposit_status === 'paid'
              ? 'success'
              : s.deposit_status === 'requested'
                ? 'warning'
                : 'secondary'
          }
        >
          {s.deposit_status} {s.deposit_amount ? `(£${s.deposit_amount})` : ''}
        </Badge>
      ),
    },
    {
      key: 'cvs',
      header: 'CVs (Req / Src / Del)',
      render: (s) => (
        <span className="font-mono text-xs">
          {s.cvs_required} / {s.cvs_sourced} / {s.cvs_delivered}
        </span>
      ),
    },
    {
      key: 'submitted_at',
      header: 'Submitted',
      render: (s) => (
        <span className="text-xs text-[var(--text-muted)]">
          {new Date(s.submitted_at).toLocaleDateString('en-GB')}
        </span>
      ),
    },
  ]

  const submissions = submissionsQuery.data?.data ?? []
  const meta = submissionsQuery.data?.meta

  return (
    <PageContainer
      title="Form Submissions"
      description="Client role requirements, deposit status (£20 pilot deposit), and CV delivery counts."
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
            placeholder="Search role, location, or work email..."
            className="pl-9"
            aria-label="Search form submissions"
          />
        </div>
        <Select
          aria-label="Filter by deposit status"
          value={depositFilter}
          onChange={(e) => {
            setDepositFilter(e.target.value)
            setPage(1)
          }}
          placeholder="All deposit statuses"
          options={[
            { label: 'Not Requested', value: 'not_requested' },
            { label: 'Requested (£20)', value: 'requested' },
            { label: 'Paid (£20)', value: 'paid' },
          ]}
        />
      </div>

      {submissionsQuery.isError && (
        <Alert variant="destructive" title="Failed to load form submissions">
          <Button size="sm" variant="outline" onClick={() => submissionsQuery.refetch()}>
            Retry
          </Button>
        </Alert>
      )}

      {submissionsQuery.isLoading ? (
        <LoadingState label="Loading form submissions..." />
      ) : submissions.length === 0 ? (
        <EmptyState
          icon={FileSpreadsheet}
          title="No form submissions found"
          description="No client role submissions matched your filter criteria."
        />
      ) : (
        <>
          <DataTable
            columns={columns}
            data={submissions}
            keyExtractor={(s) => s.id}
            onRowClick={openDetail}
          />
          {meta && (
            <Pagination page={meta.current_page} totalPages={meta.last_page} onPageChange={setPage} />
          )}
        </>
      )}

      <Modal
        open={selected !== null}
        onClose={() => setSelected(null)}
        title={selected ? `${selected.role} — ${selected.location}` : 'Submission Details'}
        description={selected?.email}
        footer={
          selected ? (
            <>
              <Button variant="outline" onClick={() => setSelected(null)}>
                Cancel
              </Button>
              <Button
                isLoading={updateMutation.isPending}
                onClick={() =>
                  updateMutation.mutate({
                    id: selected.id,
                    data: {
                      deposit_status: depositStatus,
                      deposit_amount:
                        depositStatus === 'not_requested'
                          ? null
                          : Number(depositAmount || 20),
                      cvs_sourced: Number(cvsSourced),
                      cvs_delivered: Number(cvsDelivered),
                    },
                  })
                }
              >
                Update Submission
              </Button>
            </>
          ) : undefined
        }
      >
        {selected && (
          <div className="space-y-4 text-sm">
            {updateError && <Alert variant="destructive">{updateError}</Alert>}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Must-Haves ({selected.must_haves.length}/5)
              </p>
              <ul className="mt-1 list-disc pl-5 text-xs space-y-0.5">
                {selected.must_haves.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Select
                label="Deposit Status"
                value={depositStatus}
                onChange={(e) => setDepositStatus(e.target.value as DepositStatus)}
                options={[
                  { label: 'Not Requested', value: 'not_requested' },
                  { label: 'Requested', value: 'requested' },
                  { label: 'Paid', value: 'paid' },
                ]}
              />
              <Input
                label="Deposit Amount (GBP)"
                type="number"
                step="0.01"
                value={depositAmount}
                onChange={(e) => setDepositAmount(e.target.value)}
                disabled={depositStatus === 'not_requested'}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="CVs Sourced"
                type="number"
                min={0}
                value={cvsSourced}
                onChange={(e) => setCvsSourced(Number(e.target.value))}
              />
              <Input
                label="CVs Delivered"
                type="number"
                min={0}
                value={cvsDelivered}
                onChange={(e) => setCvsDelivered(Number(e.target.value))}
              />
            </div>
          </div>
        )}
      </Modal>
    </PageContainer>
  )
}
