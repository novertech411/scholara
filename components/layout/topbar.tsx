'use client'

import { usePathname } from 'next/navigation'
import { Bell, Menu } from 'lucide-react'
import { Avatar } from '@/components/shared/avatar'
import { AcademicPeriodSelect } from '@/components/shared/academic-period-select'
import { currentUser } from '@/lib/data/school'
import { getNavItem } from '@/lib/navigation'

export function Topbar({ onOpenMenu }: { onOpenMenu: () => void }) {
  const pathname = usePathname()
  return (
    <header className="topbar">
      <button className="mobile-menu" aria-label="Open menu" onClick={onOpenMenu}>
        <Menu />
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
          <Avatar label={currentUser.initials} />
          <div>
            <strong>{currentUser.name}</strong>
            <span>{currentUser.shortRole}</span>
          </div>
        </div>
      </div>
    </header>
  )
}
