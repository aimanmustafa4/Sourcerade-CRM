import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import {
  Activity as ActivityIcon,
  ArrowRight,
  BarChart3,
  Clock,
  FileText,
  Mail,
  Megaphone,
  Plus,
  UserCheck,
  Users,
} from 'lucide-react'
import { useAuth } from '../features/auth/useAuth'
import { apiClient } from '../lib/api/client'
import { crmApi } from '../lib/api/crm'
import type { HealthStatus } from '../types/api'
import { LEAD_STAGES } from '../types/crm'
import { PageContainer } from '../components/layout/PageContainer'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { Alert } from '../components/ui/Alert'
import { LoadingState } from '../components/ui/LoadingState'

export function DashboardPage() {
  const { user } = useAuth()

  const {
    data: dashboard,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['dashboard'],
    queryFn: crmApi.getDashboard,
  })

  const { data: health } = useQuery<HealthStatus>({
    queryKey: ['system', 'health'],
    queryFn: () => apiClient.get<HealthStatus>('/api/v1/health/ready'),
    retry: false,
  })

  const todayFormatted = new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date())

  const kpiCards = [
    {
      label: 'Total Leads',
      value: dashboard?.kpis.total_leads,
      icon: Users,
      helper: 'Active pipeline & closed',
    },
    {
      label: 'Active Leads',
      value: dashboard?.kpis.active_leads,
      icon: UserCheck,
      helper: 'Excludes Won, Lost, Nurture',
    },
    {
      label: 'Active Campaigns',
      value: dashboard?.kpis.active_campaigns,
      icon: Megaphone,
      helper: 'Currently running',
    },
    {
      label: 'Pending Follow-ups',
      value: dashboard?.kpis.pending_follow_ups,
      icon: Clock,
      helper: 'Due now or overdue',
    },
    {
      label: 'Replies Received',
      value: dashboard?.kpis.replies_received,
      icon: Mail,
      helper:
        dashboard !== undefined
          ? `${dashboard.kpis.unacknowledged_replies} unacknowledged`
          : 'Total logged replies',
    },
    {
      label: 'Converted Leads',
      value: dashboard?.kpis.converted_leads,
      icon: BarChart3,
      helper: 'Stage: Won',
    },
  ]

  const stageCountsMap = new Map(
    (dashboard?.stage_distribution || []).map((s) => [s.stage, s.count])
  )

  return (
    <PageContainer
      title={`Welcome back, ${user?.name || 'Operator'}`}
      description={`${todayFormatted} — Sourcerade CRM pipeline, replies, and delivery workspace.`}
      actions={
        <>
          <Link to="/leads?action=create">
            <Button size="sm">
              <Plus className="h-4 w-4" />
              Add Lead
            </Button>
          </Link>
          <Link to="/campaigns?action=create">
            <Button variant="outline" size="sm">
              <Megaphone className="h-4 w-4" />
              Create Campaign
            </Button>
          </Link>
        </>
      }
    >
      {isError && (
        <Alert variant="destructive" title="Failed to load dashboard metrics">
          <div className="flex items-center justify-between gap-4">
            <span>Unable to fetch dashboard data from /api/v1/dashboard.</span>
            <Button size="sm" variant="outline" onClick={() => refetch()}>
              Retry
            </Button>
          </div>
        </Alert>
      )}

      {isLoading ? (
        <LoadingState label="Loading CRM dashboard..." />
      ) : (
        <>
          {/* KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            {kpiCards.map((kpi) => {
              const Icon = kpi.icon
              return (
                <Card key={kpi.label}>
                  <CardContent className="p-5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-[var(--text-muted)]">
                        {kpi.label}
                      </span>
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--bg-accent-soft)] text-[#8B5CF6]">
                        <Icon className="h-4 w-4" />
                      </div>
                    </div>
                    <p className="mt-3 text-2xl font-bold text-[var(--text-main)]">
                      {kpi.value ?? '—'}
                    </p>
                    <p className="mt-1 text-[11px] text-[var(--text-muted)]">{kpi.helper}</p>
                  </CardContent>
                </Card>
              )
            })}
          </div>

          {/* Analytics & Pipeline Overview */}
          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Pipeline Stage Distribution</CardTitle>
                <CardDescription>
                  12-stage recruitment pipeline across active and closed leads
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3">
                  {LEAD_STAGES.map((stage) => (
                    <Link
                      key={stage.value}
                      to={`/leads?stage=${stage.value}`}
                      className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 transition-colors hover:border-[#8B5CF6]"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-[var(--text-muted)]">
                          {stage.position}.
                        </span>
                        <span className="text-sm font-medium text-[var(--text-main)]">
                          {stage.label}
                        </span>
                      </div>
                      <Badge variant={stage.isActive ? 'default' : 'secondary'}>
                        {stageCountsMap.get(stage.value) ?? 0}
                      </Badge>
                    </Link>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Quick Actions & Live Backend Health */}
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Quick Actions</CardTitle>
                  <CardDescription>Jump directly to core CRM workflows</CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Link
                    to="/leads?action=create"
                    className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] px-3 py-2.5 text-sm font-medium hover:bg-[var(--bg-subtle)]"
                  >
                    <span className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-[#8B5CF6]" />
                      Add Lead
                    </span>
                    <ArrowRight className="h-4 w-4 text-[var(--text-muted)]" />
                  </Link>
                  <Link
                    to="/campaigns?action=create"
                    className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] px-3 py-2.5 text-sm font-medium hover:bg-[var(--bg-subtle)]"
                  >
                    <span className="flex items-center gap-2">
                      <Megaphone className="h-4 w-4 text-[#8B5CF6]" />
                      Create Campaign
                    </span>
                    <ArrowRight className="h-4 w-4 text-[var(--text-muted)]" />
                  </Link>
                  <Link
                    to="/templates?action=create"
                    className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] px-3 py-2.5 text-sm font-medium hover:bg-[var(--bg-subtle)]"
                  >
                    <span className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-[#8B5CF6]" />
                      Create Template
                    </span>
                    <ArrowRight className="h-4 w-4 text-[var(--text-muted)]" />
                  </Link>
                  <Link
                    to="/activities"
                    className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] px-3 py-2.5 text-sm font-medium hover:bg-[var(--bg-subtle)]"
                  >
                    <span className="flex items-center gap-2">
                      <ActivityIcon className="h-4 w-4 text-[#8B5CF6]" />
                      View Follow-ups
                    </span>
                    <ArrowRight className="h-4 w-4 text-[var(--text-muted)]" />
                  </Link>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Backend Connectivity</CardTitle>
                  <CardDescription>Live status from /api/v1/health/ready</CardDescription>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--text-muted)]">API Status</span>
                    <Badge variant={health?.status === 'healthy' ? 'success' : 'secondary'}>
                      {health?.status || 'Checking...'}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--text-muted)]">Database</span>
                    <Badge
                      variant={
                        health?.services?.database?.status === 'up' ? 'success' : 'secondary'
                      }
                    >
                      {health?.services?.database?.status || '—'}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--text-muted)]">Redis Queue</span>
                    <Badge
                      variant={health?.services?.redis?.status === 'up' ? 'success' : 'secondary'}
                    >
                      {health?.services?.redis?.status || '—'}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Recent Activity & Replies / Follow-ups */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Recent Lead Activities</CardTitle>
                <CardDescription>Latest timeline events across prospects</CardDescription>
              </CardHeader>
              <CardContent>
                {dashboard?.recent_activities.length ? (
                  <div className="space-y-3">
                    {dashboard.recent_activities.map((act) => (
                      <div
                        key={act.id}
                        className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-3 last:border-0 last:pb-0"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <Badge variant="secondary">{act.type}</Badge>
                            <span className="truncate text-sm font-medium text-[var(--text-main)]">
                              {act.lead?.name || `Lead #${act.lead_id}`}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-[var(--text-muted)] line-clamp-2">
                            {act.body}
                          </p>
                        </div>
                        <span className="shrink-0 text-[11px] text-[var(--text-muted)]">
                          {new Date(act.created_at).toLocaleDateString('en-GB')}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-[var(--text-muted)]">No recent activities recorded.</p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Upcoming &amp; Overdue Follow-ups</CardTitle>
                <CardDescription>Active leads ordered by next action due date</CardDescription>
              </CardHeader>
              <CardContent>
                {dashboard?.upcoming_follow_ups.length ? (
                  <div className="space-y-3">
                    {dashboard.upcoming_follow_ups.map((lead) => {
                      const overdue =
                        lead.next_action_due_at &&
                        new Date(lead.next_action_due_at).getTime() < Date.now()
                      return (
                        <div
                          key={lead.id}
                          className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-3 last:border-0 last:pb-0"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-[var(--text-main)]">
                              {lead.name}{' '}
                              <span className="text-xs text-[var(--text-muted)]">
                                ({lead.company})
                              </span>
                            </p>
                            <p className="mt-0.5 truncate text-xs text-[var(--text-muted)]">
                              {lead.next_action}
                            </p>
                          </div>
                          <Badge variant={overdue ? 'destructive' : 'default'}>
                            {lead.next_action_due_at
                              ? new Date(lead.next_action_due_at).toLocaleDateString('en-GB')
                              : '—'}
                          </Badge>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <p className="text-sm text-[var(--text-muted)]">No upcoming follow-ups.</p>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </PageContainer>
  )
}
