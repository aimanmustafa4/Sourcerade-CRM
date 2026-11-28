import { Link, useNavigate } from 'react-router-dom'
import { ChevronDown, LogOut, User as UserIcon } from 'lucide-react'
import { useAuth } from '../../features/auth/useAuth'
import { Dropdown } from '../ui/Dropdown'

export function UserDropdown() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const initials = (user?.name || 'U')
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  const roleLabel =
    (user as { role?: string } | null)?.role === 'admin'
      ? 'Admin'
      : (user as { role?: string } | null)?.role === 'operator'
        ? 'Operator'
        : 'CRM User'

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <Dropdown
      trigger={
        <button
          type="button"
          className="flex items-center gap-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-left transition-colors hover:bg-[var(--bg-subtle)] cursor-pointer"
        >
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#8B5CF6] text-xs font-semibold text-white">
            {initials}
          </div>
          <div className="hidden md:block leading-tight">
            <p className="text-xs font-semibold text-[var(--text-main)]">
              {user?.name || 'User'}
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">{roleLabel}</p>
          </div>
          <ChevronDown className="h-3.5 w-3.5 text-[var(--text-muted)]" />
        </button>
      }
    >
      <div className="border-b border-[var(--border-subtle)] px-3 py-2">
        <p className="text-xs font-semibold text-[var(--text-main)] truncate">{user?.name}</p>
        <p className="text-[11px] text-[var(--text-muted)] truncate">{user?.email}</p>
      </div>
      <div className="py-1">
        <Link
          to="/profile"
          className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-[var(--text-main)] hover:bg-[var(--bg-subtle)]"
        >
          <UserIcon className="h-4 w-4 text-[var(--text-muted)]" />
          Profile
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10 cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </button>
      </div>
    </Dropdown>
  )
}
