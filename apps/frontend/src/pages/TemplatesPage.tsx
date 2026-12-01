import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { FileText, Plus, Search, Trash2 } from 'lucide-react'
import { ApiError } from '../lib/api/client'
import { crmApi } from '../lib/api/crm'
import { LEAD_STAGES, type Template } from '../types/crm'
import { PageContainer } from '../components/layout/PageContainer'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Select'
import { Textarea } from '../components/ui/Textarea'
import { Modal } from '../components/ui/Modal'
import { Badge } from '../components/ui/Badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card'
import { Pagination } from '../components/ui/Pagination'
import { EmptyState } from '../components/ui/EmptyState'
import { LoadingState } from '../components/ui/LoadingState'
import { Alert } from '../components/ui/Alert'

const templateSchema = z.object({
  name: z.string().min(1, 'Template name is required'),
  stage: z.string().min(1, 'Stage is required'),
  subject: z.string().min(1, 'Subject is required'),
  body: z.string().min(1, 'Body is required'),
})

type TemplateFormValues = z.infer<typeof templateSchema>

export function TemplatesPage() {
  const queryClient = useQueryClient()
  const [searchParams, setSearchParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const [stageFilter, setStageFilter] = useState('')
  const [page, setPage] = useState(1)
  const [modalOpen, setModalOpen] = useState(searchParams.get('action') === 'create')
  const [serverError, setServerError] = useState<string | null>(null)

  const templatesQuery = useQuery({
    queryKey: ['templates', { search, stageFilter, page }],
    queryFn: () =>
      crmApi.getTemplates({
        q: search || undefined,
        stage: stageFilter || undefined,
        page,
      }),
  })

  const createMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) => crmApi.createTemplate(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['templates'] })
      closeModal()
    },
    onError: (err) => {
      setServerError(err instanceof ApiError ? err.message : 'Failed to save template.')
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => crmApi.deleteTemplate(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['templates'] })
    },
  })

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
    setServerError(null)
    if (searchParams.has('action')) {
      searchParams.delete('action')
      setSearchParams(searchParams, { replace: true })
    }
    reset()
  }

  const onSubmit = (values: TemplateFormValues) => {
    setServerError(null)
    createMutation.mutate(values)
  }

  const templates = templatesQuery.data?.data ?? []
  const meta = templatesQuery.data?.meta
  const stageLabelMap = new Map(LEAD_STAGES.map((s) => [s.value, s.label]))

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
      <div className="grid gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:grid-cols-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search template name or subject..."
            className="pl-9"
            aria-label="Search templates"
          />
        </div>
        <Select
          aria-label="Filter by stage"
          value={stageFilter}
          onChange={(e) => {
            setStageFilter(e.target.value)
            setPage(1)
          }}
          placeholder="All stages (12)"
          options={LEAD_STAGES.map((s) => ({ label: s.label, value: s.value }))}
        />
      </div>

      {templatesQuery.isError && (
        <Alert variant="destructive" title="Failed to load templates">
          <Button size="sm" variant="outline" onClick={() => templatesQuery.refetch()}>
            Retry
          </Button>
        </Alert>
      )}

      {templatesQuery.isLoading ? (
        <LoadingState label="Loading templates..." />
      ) : templates.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No templates found"
          description="Create a template for any of the 12 pipeline stages."
        />
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            {templates.map((tpl: Template) => (
              <Card key={tpl.id}>
                <CardHeader className="flex flex-row items-start justify-between gap-2 pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <CardTitle>{tpl.name}</CardTitle>
                      <Badge variant={tpl.is_active ? 'default' : 'secondary'}>
                        {stageLabelMap.get(tpl.stage) || tpl.stage}
                      </Badge>
                    </div>
                    <CardDescription className="mt-1">Subject: {tpl.subject}</CardDescription>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label={`Delete ${tpl.name}`}
                    onClick={() => {
                      if (window.confirm(`Delete template "${tpl.name}"?`)) {
                        deleteMutation.mutate(tpl.id)
                      }
                    }}
                  >
                    <Trash2 className="h-4 w-4 text-red-500" />
                  </Button>
                </CardHeader>
                <CardContent>
                  <pre className="whitespace-pre-wrap rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3 font-sans text-xs text-[var(--text-main)]">
                    {tpl.body}
                  </pre>
                </CardContent>
              </Card>
            ))}
          </div>
          {meta && (
            <Pagination page={meta.current_page} totalPages={meta.last_page} onPageChange={setPage} />
          )}
        </>
      )}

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
            <Button type="submit" form="create-template-form" isLoading={createMutation.isPending}>
              Save Template
            </Button>
          </>
        }
      >
        <form id="create-template-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {serverError && <Alert variant="destructive">{serverError}</Alert>}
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
