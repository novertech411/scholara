'use client'

import { usePathname } from 'next/navigation'
import { Bell, Menu } from 'lucide-react'
import { Avatar } from '@/components/shared/avatar'
import { AcademicPeriodSelect } from '@/components/shared/academic-period-select'
import type { ShellUser } from '@/components/layout/shell-user'
import { getNavItem } from '@/lib/navigation'

export function Topbar({ user, onOpenMenu }: { user: ShellUser; onOpenMenu: () => void }) {
  const pathname = usePathname()
  return (
    <header className="topbar">
      <button className="mobile-menu" aria-label="Open menu" onClick={onOpenMenu}>
        <Menu /> <span>Menu</span>
      </button>
      <div>
        <h1>{getNavItem(pathname).label}</h1>
        <p>Manage your school finances with clarity.</p>
      </div>
      <div className="top-actions">
        <AcademicPeriodSelect />
        <button className="icon-button" aria-label="Notifications">
          <Bell />
        </button>
        <div className="top-profile">
          <Avatar label={user.initials} />
          <div>
            <strong>{user.name}</strong>
            <span>{user.shortRole}</span>
          </div>
        </div>
      </div>
    </header>
  )
}
