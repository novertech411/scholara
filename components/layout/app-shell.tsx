'use client'

import { useState } from 'react'
import { Sidebar } from '@/components/layout/sidebar'
import { Topbar } from '@/components/layout/topbar'
import { AcademicPeriodProvider } from '@/components/providers/academic-period-provider'

/** Sidebar + topbar frame shared by every /dashboard route. */
export function AppShell({ children }: { children: React.ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false)
  return (
    <AcademicPeriodProvider>
      <main className="app-shell">
        {menuOpen && <button className="mobile-overlay" aria-label="Close menu" onClick={() => setMenuOpen(false)} />}
        <Sidebar open={menuOpen} onNavigate={() => setMenuOpen(false)} />
        <section className="app-content">
          <Topbar onOpenMenu={() => setMenuOpen(true)} />
          {children}
        </section>
      </main>
    </AcademicPeriodProvider>
  )
}
