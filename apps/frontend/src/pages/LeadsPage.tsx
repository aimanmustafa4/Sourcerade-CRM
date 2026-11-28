import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, Search, Users } from 'lucide-react'
import { LEAD_STAGES, type LeadStage } from '../types/crm'
import { PageContainer } from '../components/layout/PageContainer'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Select'
import { Modal } from '../components/ui/Modal'
import { EmptyState } from '../components/ui/EmptyState'
import { Alert } from '../components/ui/Alert'
import { BackendPendingBanner } from '../components/shared/BackendPendingBanner'

const leadSchema = z
  .object({
    name: z.string().min(1, 'Contact name is required'),
    company: z.string().min(1, 'Company is required'),
    email: z.string().min(1, 'Email is required').email('Must be a valid email address'),
    phone: z.string().optional(),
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
  const [searchParams, setSearchParams] = useSearchParams()
  const [search, setSearch] = useState(searchParams.get('q') || '')
  const [stageFilter, setStageFilter] = useState<string>('')
  const [campaignFilter, setCampaignFilter] = useState<string>('')
  const [ownerFilter, setOwnerFilter] = useState<string>('')
  const [modalOpen, setModalOpen] = useState(searchParams.get('action') === 'create')
  const [submitBlockedError, setSubmitBlockedError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<LeadFormValues>({
    resolver: zodResolver(leadSchema),
    defaultValues: {
      name: '',
      company: '',
      email: '',
      phone: '',
      stage: 'new',
      next_action: '',
      next_action_due_at: '',
    },
  })

  const closeModal = () => {
    setModalOpen(false)
    setSubmitBlockedError(null)
    if (searchParams.has('action')) {
      searchParams.delete('action')
      setSearchParams(searchParams, { replace: true })
    }
    reset()
  }

  const onSubmit = (_values: LeadFormValues) => {
    setSubmitBlockedError(
      'Cannot save lead: POST /api/v1/leads is not yet implemented on the Laravel backend.'
    )
  }

  return (
    <PageContainer
      title="Leads"
      description="Manage prospects across the 12-stage recruitment pipeline."
      actions={
        <Button size="sm" onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" />
          Add Lead
        </Button>
      }
    >
      <BackendPendingBanner
        endpoint="GET / POST /api/v1/leads"
        description="Lead listing, stage transitions, owner assignment, and activity logging are blocked until /api/v1/leads endpoints are added to apps/backend/routes/api.php."
      />

      {/* Filter Bar */}
      <div className="grid gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, company, email..."
            className="pl-9"
            aria-label="Search leads"
          />
        </div>

        <Select
          aria-label="Filter by stage"
          value={stageFilter}
          onChange={(e) => setStageFilter(e.target.value as LeadStage | '')}
          placeholder="All stages (12)"
          options={LEAD_STAGES.map((s) => ({ label: `${s.position}. ${s.label}`, value: s.value }))}
        />

        <Select
          aria-label="Filter by campaign"
          value={campaignFilter}
          onChange={(e) => setCampaignFilter(e.target.value)}
          placeholder="All campaigns"
          options={[]}
          disabled
        />

        <Select
          aria-label="Filter by owner"
          value={ownerFilter}
          onChange={(e) => setOwnerFilter(e.target.value)}
          placeholder="All owners"
          options={[]}
          disabled
        />
      </div>

      <EmptyState
        icon={Users}
        title="No leads loaded"
        description="Once GET /api/v1/leads is connected, leads will appear here with Name, Email, Phone, Campaign, Stage, Owner, Next Action, and Created Date."
        action={
          <Button variant="outline" size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" />
            Preview Add Lead Form
          </Button>
        }
      />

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
            <Button type="submit" form="create-lead-form">
              Save Lead
            </Button>
          </>
        }
      >
        <form id="create-lead-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {submitBlockedError && <Alert variant="warning">{submitBlockedError}</Alert>}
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
    </PageContainer>
  )
}
