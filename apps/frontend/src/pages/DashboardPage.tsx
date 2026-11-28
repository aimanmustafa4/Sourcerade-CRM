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
import type { HealthStatus } from '../types/api'
import { LEAD_STAGES } from '../types/crm'
import { PageContainer } from '../components/layout/PageContainer'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { BackendPendingBanner } from '../components/shared/BackendPendingBanner'

export function DashboardPage() {
  const { user } = useAuth()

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
    { label: 'Total Leads', icon: Users, helper: 'Awaiting /api/v1/dashboard' },
    { label: 'Active Leads', icon: UserCheck, helper: 'Awaiting /api/v1/dashboard' },
    { label: 'Active Campaigns', icon: Megaphone, helper: 'Awaiting /api/v1/dashboard' },
    { label: 'Pending Follow-ups', icon: Clock, helper: 'Awaiting /api/v1/dashboard' },
    { label: 'Replies Received', icon: Mail, helper: 'Awaiting /api/v1/dashboard' },
    { label: 'Converted Leads', icon: BarChart3, helper: 'Awaiting /api/v1/dashboard' },
  ]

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
      <BackendPendingBanner
        endpoint="GET /api/v1/dashboard"
        description="Live KPI totals, stage distribution, and activity feeds require GET /api/v1/dashboard on the Laravel backend. Metrics remain empty until that endpoint is implemented."
      />

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {kpiCards.map((kpi) => {
          const Icon = kpi.icon
          return (
            <Card key={kpi.label}>
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[var(--text-muted)]">{kpi.label}</span>
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--bg-accent-soft)] text-[#8B5CF6]">
                    <Icon className="h-4 w-4" />
                  </div>
                </div>
                <p className="mt-3 text-2xl font-bold text-[var(--text-main)]">—</p>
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
              12-stage recruitment pipeline defined in the Sourcerade schema
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3">
              {LEAD_STAGES.map((stage) => (
                <div
                  key={stage.value}
                  className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-[var(--text-muted)]">
                      {stage.position}.
                    </span>
                    <span className="text-sm font-medium text-[var(--text-main)]">
                      {stage.label}
                    </span>
                  </div>
                  <Badge variant={stage.isActive ? 'default' : 'secondary'}>—</Badge>
                </div>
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
                  variant={health?.services?.database?.status === 'up' ? 'success' : 'secondary'}
                >
                  {health?.services?.database?.status || '—'}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-muted)]">Redis Queue</span>
                <Badge variant={health?.services?.redis?.status === 'up' ? 'success' : 'secondary'}>
                  {health?.services?.redis?.status || '—'}
                </Badge>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Recent Activity & Replies */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Recent Lead Activities</CardTitle>
            <CardDescription>Timeline events across active prospects</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-[var(--text-muted)]">
              No activity data available until <code className="font-mono">GET /api/v1/dashboard</code>{' '}
              or <code className="font-mono">GET /api/v1/leads</code> is implemented.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Replies &amp; Upcoming Follow-ups</CardTitle>
            <CardDescription>Unacknowledged replies and overdue next actions</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-[var(--text-muted)]">
              No reply data available until <code className="font-mono">GET /api/v1/replies</code> is
              implemented.
            </p>
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  )
}
