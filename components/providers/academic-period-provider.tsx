'use client'

import { createContext, useContext } from 'react'
import { termNames, type Periods, type SessionOption } from '@/lib/types'

type AcademicPeriod = {
  /** The school's current session and term, which is what the screens show. */
  session: string
  term: string
  sessions: SessionOption[]
  current: Periods['current']
}

const AcademicPeriodContext = createContext<AcademicPeriod | null>(null)

/** Shares the school's sessions, terms and current period across every dashboard page. */
export function AcademicPeriodProvider({ periods, children }: { periods: Periods; children: React.ReactNode }) {
  const { sessions, current } = periods
  const value = { session: current?.session ?? sessions.at(-1)?.name ?? '', term: current?.term ?? termNames[0], sessions, current }
  return <AcademicPeriodContext.Provider value={value}>{children}</AcademicPeriodContext.Provider>
}

export function useAcademicPeriod() {
  const context = useContext(AcademicPeriodContext)
  if (!context) throw new Error('useAcademicPeriod must be used inside <AcademicPeriodProvider>')
  return context
}
