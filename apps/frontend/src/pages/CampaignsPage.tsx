import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Megaphone, Plus, Search, Trash2 } from 'lucide-react'
import { useAuth } from '../features/auth/useAuth'
import { ApiError } from '../lib/api/client'
import { crmApi } from '../lib/api/crm'
import type { Campaign } from '../types/crm'
import { PageContainer } from '../components/layout/PageContainer'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Select'
import { Modal } from '../components/ui/Modal'
import { Badge } from '../components/ui/Badge'
import { DataTable, type Column } from '../components/ui/DataTable'
import { Pagination } from '../components/ui/Pagination'
import { EmptyState } from '../components/ui/EmptyState'
import { LoadingState } from '../components/ui/LoadingState'
import { Alert } from '../components/ui/Alert'

const campaignSchema = z.object({
  name: z.string().min(1, 'Campaign name is required'),
  source: z.string().optional(),
  external_ref: z.string().optional(),
  status: z.enum(['active', 'paused', 'completed']),
})

type CampaignFormValues = z.infer<typeof campaignSchema>

export function CampaignsPage() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'
  const queryClient = useQueryClient()
  const [searchParams, setSearchParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [modalOpen, setModalOpen] = useState(searchParams.get('action') === 'create')
  const [serverError, setServerError] = useState<string | null>(null)

  const campaignsQuery = useQuery({
    queryKey: ['campaigns', { search, statusFilter, page }],
    queryFn: () =>
      crmApi.getCampaigns({
        q: search || undefined,
        status: statusFilter || undefined,
        page,
      }),
  })

  const createMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) => crmApi.createCampaign(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campaigns'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      closeModal()
    },
    onError: (err) => {
      setServerError(err instanceof ApiError ? err.message : 'Failed to create campaign.')
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => crmApi.deleteCampaign(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campaigns'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
    onError: (err) => {
      window.alert(err instanceof ApiError ? err.message : 'Cannot delete campaign.')
    },
  })

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CampaignFormValues>({
    resolver: zodResolver(campaignSchema),
    defaultValues: {
      name: '',
      source: 'ManyReach',
      external_ref: '',
      status: 'active',
    },
  })

  const closeModal = () => {
    setModalOpen(false)
    setServerError(null)
    if (searchParams.has('action')) {
      searchParams.delete('action')
      setSearchParams(searchParams, { replace: true })
    }
    reset()
  }

  const onSubmit = (values: CampaignFormValues) => {
    setServerError(null)
    createMutation.mutate({
      name: values.name,
      source: values.source || null,
      external_ref: values.external_ref || null,
      status: values.status,
    })
  }

  const columns: Column<Campaign>[] = [
    {
      key: 'name',
      header: 'Campaign',
      render: (c) => <span className="font-medium text-[var(--text-main)]">{c.name}</span>,
    },
    {
      key: 'source',
      header: 'Source',
      render: (c) => (
        <span className="text-xs text-[var(--text-muted)]">
          {c.source || '—'} {c.external_ref ? `(${c.external_ref})` : ''}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (c) => (
        <Badge
          variant={
            c.status === 'active' ? 'success' : c.status === 'paused' ? 'warning' : 'secondary'
          }
        >
          {c.status}
        </Badge>
      ),
    },
    {
      key: 'leads_count',
      header: 'Leads',
      render: (c) => <span className="font-medium">{c.leads_count ?? 0}</span>,
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (c) => (
        <span className="text-xs text-[var(--text-muted)]">
          {new Date(c.created_at).toLocaleDateString('en-GB')}
        </span>
      ),
    },
    ...(isAdmin
      ? [
          {
            key: 'actions',
            header: 'Actions',
            render: (c: Campaign) => (
              <Button
                size="sm"
                variant="ghost"
                aria-label={`Delete ${c.name}`}
                onClick={() => {
                  if (window.confirm(`Delete campaign "${c.name}"?`)) {
                    deleteMutation.mutate(c.id)
                  }
                }}
              >
                <Trash2 className="h-4 w-4 text-red-500" />
              </Button>
            ),
          },
        ]
      : []),
  ]

  const campaigns = campaignsQuery.data?.data ?? []
  const meta = campaignsQuery.data?.meta

  return (
    <PageContainer
      title="Campaigns"
      description="Track outreach campaigns, sources, external references, and lead counts."
      actions={
        isAdmin ? (
          <Button size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" />
            Create Campaign
          </Button>
        ) : undefined
      }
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
            placeholder="Search campaign name or external ref..."
            className="pl-9"
            aria-label="Search campaigns"
          />
        </div>
        <Select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value)
            setPage(1)
          }}
          placeholder="All statuses"
          options={[
            { label: 'Active', value: 'active' },
            { label: 'Paused', value: 'paused' },
            { label: 'Completed', value: 'completed' },
          ]}
        />
      </div>

      {campaignsQuery.isError && (
        <Alert variant="destructive" title="Failed to load campaigns">
          <Button size="sm" variant="outline" onClick={() => campaignsQuery.refetch()}>
            Retry
          </Button>
        </Alert>
      )}

      {campaignsQuery.isLoading ? (
        <LoadingState label="Loading campaigns..." />
      ) : campaigns.length === 0 ? (
        <EmptyState
          icon={Megaphone}
          title="No campaigns found"
          description="No campaigns matched your search criteria."
        />
      ) : (
        <>
          <DataTable columns={columns} data={campaigns} keyExtractor={(c) => c.id} />
          {meta && (
            <Pagination page={meta.current_page} totalPages={meta.last_page} onPageChange={setPage} />
          )}
        </>
      )}

      <Modal
        open={modalOpen}
        onClose={closeModal}
        title="Create Campaign"
        description="Admin-only operation."
        footer={
          <>
            <Button variant="outline" onClick={closeModal}>
              Cancel
            </Button>
            <Button type="submit" form="create-campaign-form" isLoading={createMutation.isPending}>
              Save Campaign
            </Button>
          </>
        }
      >
        <form id="create-campaign-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {serverError && <Alert variant="destructive">{serverError}</Alert>}
          <Input
            label="Campaign Name"
            placeholder="Campaign 3A"
            error={errors.name?.message}
            {...register('name')}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Source"
              placeholder="ManyReach"
              error={errors.source?.message}
              {...register('source')}
            />
            <Input
              label="External Reference"
              placeholder="130095"
              error={errors.external_ref?.message}
              {...register('external_ref')}
            />
          </div>
          <Select
            label="Status"
            options={[
              { label: 'Active', value: 'active' },
              { label: 'Paused', value: 'paused' },
              { label: 'Completed', value: 'completed' },
            ]}
            error={errors.status?.message}
            {...register('status')}
          />
        </form>
      </Modal>
    </PageContainer>
  )
}
