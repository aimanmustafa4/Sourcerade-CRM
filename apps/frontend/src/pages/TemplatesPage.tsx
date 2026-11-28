import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { FileText, Plus, Search } from 'lucide-react'
import { LEAD_STAGES } from '../types/crm'
import { PageContainer } from '../components/layout/PageContainer'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Select'
import { Textarea } from '../components/ui/Textarea'
import { Modal } from '../components/ui/Modal'
import { EmptyState } from '../components/ui/EmptyState'
import { Alert } from '../components/ui/Alert'
import { BackendPendingBanner } from '../components/shared/BackendPendingBanner'

const templateSchema = z.object({
  name: z.string().min(1, 'Template name is required'),
  stage: z.string().min(1, 'Stage is required'),
  subject: z.string().min(1, 'Subject is required'),
  body: z.string().min(1, 'Body is required'),
})

type TemplateFormValues = z.infer<typeof templateSchema>

export function TemplatesPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const [stageFilter, setStageFilter] = useState('')
  const [modalOpen, setModalOpen] = useState(searchParams.get('action') === 'create')
  const [submitBlockedError, setSubmitBlockedError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<TemplateFormValues>({
    resolver: zodResolver(templateSchema),
    defaultValues: {
      name: '',
      stage: 'new',
      subject: '',
      body: '',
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

  const onSubmit = (_values: TemplateFormValues) => {
    setSubmitBlockedError(
      'Cannot save template: POST /api/v1/templates is not yet implemented on the Laravel backend.'
    )
  }

  return (
    <PageContainer
      title="Templates"
      description="Copyable email templates grouped by pipeline stage with lead placeholders."
      actions={
        <Button size="sm" onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" />
          Create Template
        </Button>
      }
    >
      <BackendPendingBanner endpoint="GET / POST / PATCH / DELETE /api/v1/templates" />

      <div className="grid gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:grid-cols-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search template name or subject..."
            className="pl-9"
            aria-label="Search templates"
          />
        </div>
        <Select
          aria-label="Filter by stage"
          value={stageFilter}
          onChange={(e) => setStageFilter(e.target.value)}
          placeholder="All stages (12)"
          options={LEAD_STAGES.map((s) => ({ label: s.label, value: s.value }))}
        />
      </div>

      <EmptyState
        icon={FileText}
        title="No templates loaded"
        description="Stage templates supporting {{lead_name}}, {{first_name}}, {{company}}, and {{form_link}} will appear here once /api/v1/templates is implemented."
        action={
          <Button variant="outline" size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" />
            Preview Create Template Form
          </Button>
        }
      />

      <Modal
        open={modalOpen}
        onClose={closeModal}
        title="Create Template"
        description="Allowed placeholders: {{lead_name}}, {{first_name}}, {{company}}, {{form_link}}"
        footer={
          <>
            <Button variant="outline" onClick={closeModal}>
              Cancel
            </Button>
            <Button type="submit" form="create-template-form">
              Save Template
            </Button>
          </>
        }
      >
        <form id="create-template-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {submitBlockedError && <Alert variant="warning">{submitBlockedError}</Alert>}
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Template Name"
              placeholder="Send Personal Form Link"
              error={errors.name?.message}
              {...register('name')}
            />
            <Select
              label="Pipeline Stage"
              options={LEAD_STAGES.map((s) => ({ label: s.label, value: s.value }))}
              error={errors.stage?.message}
              {...register('stage')}
            />
          </div>
          <Input
            label="Subject"
            placeholder="Your role details form - {{company}}"
            error={errors.subject?.message}
            {...register('subject')}
          />
          <Textarea
            label="Body"
            placeholder="Hi {{first_name}}, please share your role details here: {{form_link}}"
            error={errors.body?.message}
            {...register('body')}
          />
        </form>
      </Modal>
    </PageContainer>
  )
}
