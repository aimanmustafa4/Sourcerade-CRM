import { useQuery } from '@tanstack/react-query'
import { apiClient } from '../lib/api/client'
import type { HealthStatus } from '../types/api'
import { PageContainer } from '../components/layout/PageContainer'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card'
import { Input } from '../components/ui/Input'
import { Badge } from '../components/ui/Badge'
import { BackendPendingBanner } from '../components/shared/BackendPendingBanner'

export function SettingsPage() {
  const { data: health } = useQuery<HealthStatus>({
    queryKey: ['system', 'health'],
    queryFn: () => apiClient.get<HealthStatus>('/api/v1/health/ready'),
    retry: false,
  })

  return (
    <PageContainer
      title="Settings"
      description="Admin configuration for notifications, public form URL, Wise payment link, and SMTP sender."
    >
      <BackendPendingBanner
        endpoint="GET / PATCH /api/v1/settings"
        description="Reading and updating the four settings keys (notification_email, form_url, wise_link, smtp_from_address) requires GET/PATCH /api/v1/settings on the backend. Fields are read-only until connected."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Notification &amp; Form Settings</CardTitle>
            <CardDescription>
              Keys stored in the PostgreSQL settings table (no secrets stored here)
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input
              label="Notification Email"
              value=""
              placeholder="Awaiting GET /api/v1/settings"
              disabled
              readOnly
            />
            <Input
              label="Public Form Base URL"
              value=""
              placeholder="Awaiting GET /api/v1/settings"
              disabled
              readOnly
            />
            <Input
              label="Wise Deposit Link"
              value=""
              placeholder="TBD (empty until configured)"
              disabled
              readOnly
            />
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Email Configuration</CardTitle>
              <CardDescription>
                SMTP host and credentials live in environment variables only and are never exposed
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input
                label="SMTP From Address"
                value=""
                placeholder="TBD (empty until configured)"
                disabled
                readOnly
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Environment &amp; Runtime</CardTitle>
              <CardDescription>Live metadata from /api/v1/health/ready</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-muted)]">Environment</span>
                <Badge variant="secondary">{health?.environment || '—'}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-muted)]">Laravel</span>
                <span className="font-mono text-xs">{health?.version?.laravel || '—'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-muted)]">PHP</span>
                <span className="font-mono text-xs">{health?.version?.php || '—'}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </PageContainer>
  )
}
