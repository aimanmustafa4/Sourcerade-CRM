import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Eye, Plus, Search, Trash2, Users } from 'lucide-react'
import { ApiError } from '../lib/api/client'
import { crmApi } from '../lib/api/crm'
import { LEAD_STAGES, type Lead, type LeadStage } from '../types/crm'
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

const leadSchema = z
  .object({
    campaign_id: z.string().min(1, 'Campaign is required'),
    name: z.string().min(1, 'Contact name is required'),
    company: z.string().min(1, 'Company is required'),
    email: z.string().min(1, 'Email is required').email('Must be a valid email address'),
    phone: z.string().optional(),
    owner_id: z.string().optional(),
    stage: z.string().min(1, 'Stage is required'),
    next_action: z.string().optional(),
    next_action_due_at: z.string().optional(),
  })
  .refine(
    (data) => {
      const isClosed = ['won', 'lost', 'nurture'].includes(data.stage)
      if (isClosed) return true
      return Boolean(data.next_action?.trim() && data.next_action_due_at?.trim())
    },
    {
      message: 'Active stages require both a next action and a due date.',
      path: ['next_action'],
    }
  )

type LeadFormValues = z.infer<typeof leadSchema>

export function LeadsPage() {
  const queryClient = useQueryClient()
  const [searchParams, setSearchParams] = useSearchParams()
  const [search, setSearch] = useState(searchParams.get('q') || '')
  const [stageFilter, setStageFilter] = useState<string>(searchParams.get('stage') || '')
  const [campaignFilter, setCampaignFilter] = useState<string>('')
  const [ownerFilter, setOwnerFilter] = useState<string>('')
  const [page, setPage] = useState(1)
  const [modalOpen, setModalOpen] = useState(searchParams.get('action') === 'create')
  const [selectedLeadId, setSelectedLeadId] = useState<number | null>(null)
  const [serverError, setServerError] = useState<string | null>(null)

  const leadsQuery = useQuery({
    queryKey: ['leads', { search, stageFilter, campaignFilter, ownerFilter, page }],
    queryFn: () =>
      crmApi.getLeads({
        q: search || undefined,
        stage: stageFilter || undefined,
        campaign_id: campaignFilter || undefined,
        owner_id: ownerFilter || undefined,
        page,
      }),
  })

  const campaignsQuery = useQuery({
    queryKey: ['campaigns', 'all'],
    queryFn: () => crmApi.getCampaigns({ per_page: 100 }),
  })

  const usersQuery = useQuery({
    queryKey: ['users'],
    queryFn: crmApi.getUsers,
  })

  const leadDetailQuery = useQuery({
    queryKey: ['lead', selectedLeadId],
    queryFn: () => crmApi.getLead(selectedLeadId!),
    enabled: selectedLeadId !== null,
  })

  const createMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) => crmApi.createLead(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leads'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      closeModal()
    },
    onError: (err) => {
      setServerError(err instanceof ApiError ? err.message : 'Failed to create lead.')
    },
  })

  const updateStageMutation = useMutation({
    mutationFn: ({ id, stage }: { id: number; stage: string }) =>
      crmApi.updateLead(id, { stage }),
    onSuccess: (_res, vars) => {
      queryClient.invalidateQueries({ queryKey: ['leads'] })
      queryClient.invalidateQueries({ queryKey: ['lead', vars.id] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => crmApi.deleteLead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leads'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      setSelectedLeadId(null)
    },
  })

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<LeadFormValues>({
    resolver: zodResolver(leadSchema),
    defaultValues: {
      campaign_id: '',
      name: '',
      company: '',
      email: '',
      phone: '',
      owner_id: '',
      stage: 'new',
      next_action: '',
      next_action_due_at: '',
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

  const onSubmit = (values: LeadFormValues) => {
    setServerError(null)
    createMutation.mutate({
      campaign_id: Number(values.campaign_id),
      name: values.name,
      company: values.company,
      email: values.email,
      phone: values.phone || null,
      owner_id: values.owner_id ? Number(values.owner_id) : null,
      stage: values.stage,
      next_action: values.next_action || null,
      next_action_due_at: values.next_action_due_at || null,
    })
  }

  const stageLabelMap = new Map(LEAD_STAGES.map((s) => [s.value, s.label]))

  const columns: Column<Lead>[] = [
    {
      key: 'name',
      header: 'Lead',
      render: (lead) => (
        <div>
          <p className="font-medium text-[var(--text-main)]">{lead.name}</p>
          <p className="text-xs text-[var(--text-muted)]">{lead.company}</p>
        </div>
      ),
    },
    {
      key: 'email',
      header: 'Contact',
      render: (lead) => (
        <div className="text-xs">
          <p className="text-[var(--text-main)]">{lead.email}</p>
          {lead.phone && <p className="text-[var(--text-muted)]">{lead.phone}</p>}
        </div>
      ),
    },
    {
      key: 'campaign',
      header: 'Campaign',
      render: (lead) => <span className="text-xs">{lead.campaign?.name || '—'}</span>,
    },
    {
      key: 'stage',
      header: 'Stage',
      render: (lead) => (
        <div className="flex items-center gap-1.5">
          <Badge variant={lead.do_not_contact ? 'destructive' : 'default'}>
            {stageLabelMap.get(lead.stage) || lead.stage}
          </Badge>
          {lead.do_not_contact && <Badge variant="destructive">DNC</Badge>}
        </div>
      ),
    },
    {
      key: 'owner',
      header: 'Owner',
      render: (lead) => <span className="text-xs">{lead.owner?.name || 'Unassigned'}</span>,
    },
    {
      key: 'next_action',
      header: 'Next Action',
      render: (lead) => (
        <div className="max-w-[200px] text-xs">
          <p className="truncate text-[var(--text-main)]">{lead.next_action || '—'}</p>
          {lead.next_action_due_at && (
            <p className="text-[var(--text-muted)]">
              Due {new Date(lead.next_action_due_at).toLocaleDateString('en-GB')}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (lead) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <Button
            size="sm"
            variant="ghost"
            aria-label={`View ${lead.name}`}
            onClick={() => setSelectedLeadId(lead.id)}
          >
            <Eye className="h-4 w-4" />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            aria-label={`Archive ${lead.name}`}
            onClick={() => {
              if (window.confirm(`Archive lead "${lead.name}"?`)) {
                deleteMutation.mutate(lead.id)
              }
            }}
          >
            <Trash2 className="h-4 w-4 text-red-500" />
          </Button>
        </div>
      ),
    },
  ]

  const leads = leadsQuery.data?.data ?? []
  const meta = leadsQuery.data?.meta
  const campaigns = campaignsQuery.data?.data ?? []
  const users = usersQuery.data?.data ?? []

  return (
    <PageContainer
      title={`Leads${meta ? ` (${meta.total})` : ''}`}
      description="Manage prospects across the 12-stage recruitment pipeline."
      actions={
        <Button size="sm" onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" />
          Add Lead
        </Button>
      }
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
            placeholder="Search name, company, email..."
            className="pl-9"
            aria-label="Search leads"
          />
        </div>

        <Select
          aria-label="Filter by stage"
          value={stageFilter}
          onChange={(e) => {
            setStageFilter(e.target.value as LeadStage | '')
            setPage(1)
          }}
          placeholder="All stages (12)"
          options={LEAD_STAGES.map((s) => ({ label: `${s.position}. ${s.label}`, value: s.value }))}
        />

        <Select
          aria-label="Filter by campaign"
          value={campaignFilter}
          onChange={(e) => {
            setCampaignFilter(e.target.value)
            setPage(1)
          }}
          placeholder="All campaigns"
          options={campaigns.map((c) => ({ label: c.name, value: String(c.id) }))}
        />

        <Select
          aria-label="Filter by owner"
          value={ownerFilter}
          onChange={(e) => {
            setOwnerFilter(e.target.value)
            setPage(1)
          }}
          placeholder="All owners"
          options={users.map((u) => ({ label: u.name, value: String(u.id) }))}
        />
      </div>

      {leadsQuery.isError && (
        <Alert variant="destructive" title="Failed to load leads">
          <Button size="sm" variant="outline" onClick={() => leadsQuery.refetch()}>
            Retry
          </Button>
        </Alert>
      )}

      {leadsQuery.isLoading ? (
        <LoadingState label="Loading leads..." />
      ) : leads.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No leads found"
          description="Try clearing your filters or add a new lead to the pipeline."
          action={
            <Button size="sm" onClick={() => setModalOpen(true)}>
              <Plus className="h-4 w-4" />
              Add Lead
            </Button>
          }
        />
      ) : (
        <>
          <DataTable
            columns={columns}
            data={leads}
            keyExtractor={(l) => l.id}
            onRowClick={(l) => setSelectedLeadId(l.id)}
          />
          {meta && (
            <Pagination page={meta.current_page} totalPages={meta.last_page} onPageChange={setPage} />
          )}
        </>
      )}

      {/* Create Lead Modal */}
      <Modal
        open={modalOpen}
        onClose={closeModal}
        title="Add Lead"
        description="Active leads require a next action and due date per Sourcerade pipeline rules."
        footer={
          <>
            <Button variant="outline" onClick={closeModal}>
              Cancel
            </Button>
            <Button type="submit" form="create-lead-form" isLoading={createMutation.isPending}>
              Save Lead
            </Button>
          </>
        }
      >
        <form id="create-lead-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {serverError && <Alert variant="destructive">{serverError}</Alert>}
          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Campaign"
              placeholder="Select campaign"
              options={campaigns.map((c) => ({ label: c.name, value: String(c.id) }))}
              error={errors.campaign_id?.message}
              {...register('campaign_id')}
            />
            <Select
              label="Owner"
              placeholder="Unassigned"
              options={users.map((u) => ({ label: u.name, value: String(u.id) }))}
              error={errors.owner_id?.message}
              {...register('owner_id')}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Contact Name"
              placeholder="Oliver Bennett"
              error={errors.name?.message}
              {...register('name')}
            />
            <Input
              label="Company"
              placeholder="Midlands Haulage Ltd"
              error={errors.company?.message}
              {...register('company')}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Email"
              type="email"
              placeholder="oliver@example.test"
              error={errors.email?.message}
              {...register('email')}
            />
            <Input
              label="Phone"
              placeholder="+44 7700 900123"
              error={errors.phone?.message}
              {...register('phone')}
            />
          </div>
          <Select
            label="Stage"
            options={LEAD_STAGES.map((s) => ({ label: s.label, value: s.value }))}
            error={errors.stage?.message}
            {...register('stage')}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Next Action"
              placeholder="Send initial outreach email"
              error={errors.next_action?.message}
              {...register('next_action')}
            />
            <Input
              label="Next Action Due At"
              type="datetime-local"
              error={errors.next_action_due_at?.message}
              {...register('next_action_due_at')}
            />
          </div>
        </form>
      </Modal>

      {/* Lead Detail Modal */}
      <Modal
        open={selectedLeadId !== null}
        onClose={() => setSelectedLeadId(null)}
        title={leadDetailQuery.data?.data.name || 'Lead Details'}
        description={leadDetailQuery.data?.data.company}
        size="lg"
      >
        {leadDetailQuery.isLoading ? (
          <LoadingState label="Loading lead details..." />
        ) : leadDetailQuery.data?.data ? (
          <div className="space-y-5 text-sm">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <p className="text-xs text-[var(--text-muted)]">Email</p>
                <p className="font-medium">{leadDetailQuery.data.data.email}</p>
              </div>
              <div>
                <p className="text-xs text-[var(--text-muted)]">Phone</p>
                <p className="font-medium">{leadDetailQuery.data.data.phone || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-[var(--text-muted)]">Next Action</p>
                <p className="font-medium">{leadDetailQuery.data.data.next_action || '—'}</p>
              </div>
              <div>
                <Select
                  label="Pipeline Stage"
                  value={leadDetailQuery.data.data.stage}
                  disabled={updateStageMutation.isPending}
                  onChange={(e) =>
                    updateStageMutation.mutate({
                      id: leadDetailQuery.data!.data.id,
                      stage: e.target.value,
                    })
                  }
                  options={LEAD_STAGES.map((s) => ({ label: s.label, value: s.value }))}
                />
              </div>
            </div>

            <div>
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Activity Timeline
              </h4>
              {leadDetailQuery.data.data &&
              (leadDetailQuery.data.data as Lead & { activities?: { id: number; type: string; body: string; created_at: string }[] })
                .activities?.length ? (
                <div className="space-y-2">
                  {(
                    leadDetailQuery.data.data as Lead & {
                      activities: { id: number; type: string; body: string; created_at: string }[]
                    }
                  ).activities.map((act) => (
                    <div
                      key={act.id}
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3"
                    >
                      <div className="flex items-center justify-between">
                        <Badge variant="secondary">{act.type}</Badge>
                        <span className="text-xs text-[var(--text-muted)]">
                          {new Date(act.created_at).toLocaleString('en-GB')}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs">{act.body}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[var(--text-muted)]">No activities recorded yet.</p>
              )}
            </div>
          </div>
        ) : null}
      </Modal>
    </PageContainer>
  )
}
