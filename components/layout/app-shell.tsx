'use client'

import { useState } from 'react'
import { Sidebar } from '@/components/layout/sidebar'
import { Topbar } from '@/components/layout/topbar'
import { AcademicPeriodProvider } from '@/components/providers/academic-period-provider'
import type { ShellUser } from '@/components/layout/shell-user'
import type { Periods } from '@/lib/types'

/** Sidebar + topbar frame shared by every /dashboard route. */
export function AppShell({ user, periods, children }: { user: ShellUser; periods: Periods; children: React.ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false)
  return (
    <AcademicPeriodProvider periods={periods}>
      <main className="app-shell">
        {menuOpen && <button className="mobile-overlay" aria-label="Close menu" onClick={() => setMenuOpen(false)} />}
        <Sidebar user={user} open={menuOpen} onNavigate={() => setMenuOpen(false)} />
        <section className="app-content">
          <Topbar user={user} onOpenMenu={() => setMenuOpen(true)} />
          {children}
        </section>
      </main>
    </AcademicPeriodProvider>
  )
}
