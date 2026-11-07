'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LogOut, MoreHorizontal, X } from 'lucide-react'
import { Brand } from '@/components/layout/brand'
import { Avatar } from '@/components/shared/avatar'
import type { ShellUser } from '@/components/layout/shell-user'
import { signOut } from '@/lib/auth-actions'
import { dashboardNav, isNavActive } from '@/lib/navigation'

export function Sidebar({ user, open, onNavigate }: { user: ShellUser; open: boolean; onNavigate: () => void }) {
  const pathname = usePathname()
  return (
    <aside className={`sidebar ${open ? 'open' : ''}`}>
      <button className="sidebar-close" aria-label="Close menu" onClick={onNavigate}>
        <X /> Close
      </button>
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
          <Avatar label={user.initials} />
          <div>
            <strong>{user.name}</strong>
            <span>{user.role}</span>
          </div>
          <MoreHorizontal />
        </div>
        <form action={signOut}>
          <button type="submit" className="logout">
            <LogOut /> Sign out
          </button>
        </form>
      </div>
    </aside>
  )
}
