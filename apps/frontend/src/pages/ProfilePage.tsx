import { Shield, User as UserIcon } from 'lucide-react'
import { useAuth } from '../features/auth/useAuth'
import { PageContainer } from '../components/layout/PageContainer'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card'
import { Badge } from '../components/ui/Badge'
import { Alert } from '../components/ui/Alert'

export function ProfilePage() {
  const { user } = useAuth()
  const role = (user as { role?: string } | null)?.role

  return (
    <PageContainer
      title="Profile"
      description="Your authenticated Sourcerade CRM account details."
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--bg-accent-soft)] text-[#8B5CF6]">
                <UserIcon className="h-5 w-5" />
              </div>
              <div>
                <CardTitle>{user?.name || 'Authenticated User'}</CardTitle>
                <CardDescription>{user?.email}</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
              <span className="text-[var(--text-muted)]">User ID</span>
              <span className="font-mono font-medium">#{user?.id}</span>
            </div>
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
              <span className="text-[var(--text-muted)]">Role</span>
              <Badge variant={role === 'admin' ? 'default' : 'secondary'}>
                <Shield className="mr-1 h-3 w-3" />
                {role ? role.toUpperCase() : 'Member (not exposed by UserResource)'}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[var(--text-muted)]">Member Since</span>
              <span className="font-medium">
                {user?.created_at ? new Date(user.created_at).toLocaleDateString('en-GB') : '—'}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Password &amp; Security</CardTitle>
            <CardDescription>
              Role and permissions are managed server-side and cannot be changed here.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Alert variant="info" title="Password update not enabled">
              No password-change endpoint is registered in{' '}
              <code className="font-mono">apps/backend/routes/api.php</code> yet.
            </Alert>
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  )
}
