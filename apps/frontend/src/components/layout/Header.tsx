import { Menu } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { SearchBar } from '../shared/SearchBar'
import { NotificationDropdown } from '../shared/NotificationDropdown'
import { ThemeToggle } from '../shared/ThemeToggle'
import { UserDropdown } from '../shared/UserDropdown'
import { NAV_ITEMS } from './navItems'

interface HeaderProps {
  onOpenMobileMenu: () => void
}

export function Header({ onOpenMobileMenu }: HeaderProps) {
  const location = useLocation()
  const matched =
    NAV_ITEMS.find((item) => item.to === location.pathname) ||
    (location.pathname === '/profile' ? { label: 'Profile' } : { label: 'Workspace' })

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-4 backdrop-blur-xs sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open menu"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] lg:hidden cursor-pointer"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="flex items-center gap-2 text-sm">
          <span className="hidden sm:inline text-[var(--text-muted)]">Sourcerade CRM</span>
          <span className="hidden sm:inline text-[var(--text-muted)]">/</span>
          <h1 className="font-semibold text-[var(--text-main)]">{matched.label}</h1>
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        <SearchBar />
        <NotificationDropdown />
        <ThemeToggle />
        <UserDropdown />
      </div>
    </header>
  )
}
