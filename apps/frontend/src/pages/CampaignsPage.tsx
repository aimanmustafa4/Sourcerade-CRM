import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Megaphone, Plus, Search } from 'lucide-react'
import { PageContainer } from '../components/layout/PageContainer'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Select'
import { Modal } from '../components/ui/Modal'
import { EmptyState } from '../components/ui/EmptyState'
import { Alert } from '../components/ui/Alert'
import { BackendPendingBanner } from '../components/shared/BackendPendingBanner'

const campaignSchema = z.object({
  name: z.string().min(1, 'Campaign name is required'),
  source: z.string().optional(),
  external_ref: z.string().optional(),
  status: z.enum(['active', 'paused', 'completed']),
})

type CampaignFormValues = z.infer<typeof campaignSchema>

export function CampaignsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [modalOpen, setModalOpen] = useState(searchParams.get('action') === 'create')
  const [submitBlockedError, setSubmitBlockedError] = useState<string | null>(null)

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
    setSubmitBlockedError(null)
    if (searchParams.has('action')) {
      searchParams.delete('action')
      setSearchParams(searchParams, { replace: true })
    }
    reset()
  }

  const onSubmit = (_values: CampaignFormValues) => {
    setSubmitBlockedError(
      'Cannot create campaign: POST /api/v1/campaigns is not yet implemented on the Laravel backend.'
    )
  }

  return (
    <PageContainer
      title="Campaigns"
      description="Track outreach campaigns, sources, external references, and lead counts."
      actions={
        <Button size="sm" onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" />
          Create Campaign
        </Button>
      }
    >
      <BackendPendingBanner endpoint="GET / POST / PATCH /api/v1/campaigns" />

      <div className="grid gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:grid-cols-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search campaign name or external ref..."
            className="pl-9"
            aria-label="Search campaigns"
          />
        </div>
        <Select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          placeholder="All statuses"
          options={[
            { label: 'Active', value: 'active' },
            { label: 'Paused', value: 'paused' },
            { label: 'Completed', value: 'completed' },
          ]}
        />
      </div>

      <EmptyState
        icon={Megaphone}
        title="No campaigns loaded"
        description="Campaigns (name, source, external reference, status, lead count, and created date) will display here once /api/v1/campaigns is implemented."
        action={
          <Button variant="outline" size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" />
            Preview Create Campaign Form
          </Button>
        }
      />

      <Modal
        open={modalOpen}
        onClose={closeModal}
        title="Create Campaign"
        description="Admin-only operation once backend campaign endpoints are enabled."
        footer={
          <>
            <Button variant="outline" onClick={closeModal}>
              Cancel
            </Button>
            <Button type="submit" form="create-campaign-form">
              Save Campaign
            </Button>
          </>
        }
      >
        <form id="create-campaign-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {submitBlockedError && <Alert variant="warning">{submitBlockedError}</Alert>}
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
