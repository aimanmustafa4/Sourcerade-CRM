import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Save } from 'lucide-react'
import { useAuth } from '../features/auth/useAuth'
import { ApiError, apiClient } from '../lib/api/client'
import { crmApi } from '../lib/api/crm'
import type { HealthStatus } from '../types/api'
import { PageContainer } from '../components/layout/PageContainer'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card'
import { Input } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { Alert } from '../components/ui/Alert'
import { LoadingState } from '../components/ui/LoadingState'

export function SettingsPage() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'
  const queryClient = useQueryClient()

  const [notificationEmail, setNotificationEmail] = useState('')
  const [formUrl, setFormUrl] = useState('')
  const [wiseLink, setWiseLink] = useState('')
  const [smtpFromAddress, setSmtpFromAddress] = useState('')
  const [feedback, setFeedback] = useState<{ type: 'success' | 'destructive'; text: string } | null>(
    null
  )

  const settingsQuery = useQuery({
    queryKey: ['settings'],
    queryFn: crmApi.getSettings,
    enabled: isAdmin,
    retry: false,
  })

  const { data: health } = useQuery<HealthStatus>({
    queryKey: ['system', 'health'],
    queryFn: () => apiClient.get<HealthStatus>('/api/v1/health/ready'),
    retry: false,
  })

  useEffect(() => {
    if (settingsQuery.data?.settings) {
      const s = settingsQuery.data.settings
      setNotificationEmail(s.notification_email ?? '')
      setFormUrl(s.form_url ?? '')
      setWiseLink(s.wise_link ?? '')
      setSmtpFromAddress(s.smtp_from_address ?? '')
    }
  }, [settingsQuery.data])

  const updateMutation = useMutation({
    mutationFn: () =>
      crmApi.updateSettings({
        notification_email: notificationEmail.trim() || null,
        form_url: formUrl.trim() || null,
        wise_link: wiseLink.trim() || null,
        smtp_from_address: smtpFromAddress.trim() || null,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings'] })
      setFeedback({ type: 'success', text: 'Settings saved successfully.' })
    },
    onError: (err) => {
      setFeedback({
        type: 'destructive',
        text: err instanceof ApiError ? err.message : 'Failed to update settings.',
      })
    },
  })

  return (
    <PageContainer
      title="Settings"
      description="Admin configuration for notifications, public form URL, Wise payment link, and SMTP sender."
    >
      {!isAdmin && (
        <Alert variant="warning" title="Admin access required">
          Only administrators can view or update CRM settings.
        </Alert>
      )}

      {feedback && <Alert variant={feedback.type}>{feedback.text}</Alert>}

      {isAdmin && settingsQuery.isLoading ? (
        <LoadingState label="Loading settings..." />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Notification &amp; Form Settings</CardTitle>
              <CardDescription>
                Keys stored in the PostgreSQL settings table (TBD values remain empty)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input
                label="Notification Email"
                type="email"
                value={notificationEmail}
                onChange={(e) => setNotificationEmail(e.target.value)}
                disabled={!isAdmin}
              />
              <Input
                label="Public Form Base URL"
                type="url"
                value={formUrl}
                onChange={(e) => setFormUrl(e.target.value)}
                disabled={!isAdmin}
              />
              <Input
                label="Wise Deposit Link"
                type="url"
                value={wiseLink}
                placeholder="Not yet configured"
                onChange={(e) => setWiseLink(e.target.value)}
                disabled={!isAdmin}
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
                  type="email"
                  value={smtpFromAddress}
                  placeholder="Not yet configured"
                  onChange={(e) => setSmtpFromAddress(e.target.value)}
                  disabled={!isAdmin}
                />
                {isAdmin && (
                  <Button
                    isLoading={updateMutation.isPending}
                    onClick={() => {
                      setFeedback(null)
                      updateMutation.mutate()
                    }}
                  >
                    <Save className="h-4 w-4" />
                    Save Settings
                  </Button>
                )}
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
      )}
    </PageContainer>
  )
}
