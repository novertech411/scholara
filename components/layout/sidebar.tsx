'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LogOut, MoreHorizontal } from 'lucide-react'
import { Brand } from '@/components/layout/brand'
import { Avatar } from '@/components/shared/avatar'
import { currentUser } from '@/lib/data/school'
import { dashboardNav, isNavActive } from '@/lib/navigation'

export function Sidebar({ open, onNavigate }: { open: boolean; onNavigate: () => void }) {
  const pathname = usePathname()
  return (
    <aside className={`sidebar ${open ? 'open' : ''}`}>
      <Brand />
      <nav className="nav-list">
        {dashboardNav.map(({ label, href, icon: Icon }) => {
          const active = isNavActive(pathname, href)
          return (
            <Link key={href} href={href} className={`nav-item ${active ? 'active' : ''}`} aria-current={active ? 'page' : undefined} onClick={onNavigate}>
              <Icon /> <span>{label}</span>
            </Link>
          )
        })}
      </nav>
      <div className="sidebar-bottom">
        <div className="profile">
          <Avatar label={currentUser.initials} />
          <div>
            <strong>{currentUser.name}</strong>
            <span>{currentUser.role}</span>
          </div>
          <MoreHorizontal />
        </div>
        <Link href="/" className="logout">
          <LogOut /> Sign out
        </Link>
      </div>
    </aside>
  )
}
