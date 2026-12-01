import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { KeyRound, Save, Shield, User as UserIcon } from 'lucide-react'
import { useAuth } from '../features/auth/useAuth'
import { ApiError } from '../lib/api/client'
import { crmApi } from '../lib/api/crm'
import { PageContainer } from '../components/layout/PageContainer'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card'
import { Badge } from '../components/ui/Badge'
import { Input } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import { Alert } from '../components/ui/Alert'

export function ProfilePage() {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  const [name, setName] = useState(user?.name || '')
  const [profileFeedback, setProfileFeedback] = useState<{
    type: 'success' | 'destructive'
    text: string
  } | null>(null)

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordFeedback, setPasswordFeedback] = useState<{
    type: 'success' | 'destructive'
    text: string
  } | null>(null)

  const profileMutation = useMutation({
    mutationFn: () => crmApi.updateProfile({ name }),
    onSuccess: (res) => {
      queryClient.setQueryData(['auth', 'me'], { user: res.user })
      setProfileFeedback({ type: 'success', text: 'Profile updated.' })
    },
    onError: (err) => {
      setProfileFeedback({
        type: 'destructive',
        text: err instanceof ApiError ? err.message : 'Failed to update profile.',
      })
    },
  })

  const passwordMutation = useMutation({
    mutationFn: () =>
      crmApi.updatePassword({
        current_password: currentPassword,
        password: newPassword,
        password_confirmation: confirmPassword,
      }),
    onSuccess: () => {
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setPasswordFeedback({ type: 'success', text: 'Password updated successfully.' })
    },
    onError: (err) => {
      setPasswordFeedback({
        type: 'destructive',
        text: err instanceof ApiError ? err.message : 'Failed to update password.',
      })
    },
  })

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
          <CardContent className="space-y-4 text-sm">
            {profileFeedback && <Alert variant={profileFeedback.type}>{profileFeedback.text}</Alert>}
            <Input
              label="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
              <span className="text-[var(--text-muted)]">Role (server-managed)</span>
              <Badge variant={user?.role === 'admin' ? 'default' : 'secondary'}>
                <Shield className="mr-1 h-3 w-3" />
                {(user?.role || 'operator').toUpperCase()}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[var(--text-muted)]">Member Since</span>
              <span className="font-medium">
                {user?.created_at ? new Date(user.created_at).toLocaleDateString('en-GB') : '—'}
              </span>
            </div>
            <Button
              isLoading={profileMutation.isPending}
              onClick={() => {
                setProfileFeedback(null)
                profileMutation.mutate()
              }}
            >
              <Save className="h-4 w-4" />
              Save Profile
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Change Password</CardTitle>
            <CardDescription>
              Update your account password securely. Role permissions remain server-managed.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {passwordFeedback && (
              <Alert variant={passwordFeedback.type}>{passwordFeedback.text}</Alert>
            )}
            <Input
              label="Current Password"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
            <Input
              label="New Password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
            <Input
              label="Confirm New Password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
            <Button
              variant="outline"
              isLoading={passwordMutation.isPending}
              onClick={() => {
                setPasswordFeedback(null)
                passwordMutation.mutate()
              }}
            >
              <KeyRound className="h-4 w-4" />
              Update Password
            </Button>
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  )
}
