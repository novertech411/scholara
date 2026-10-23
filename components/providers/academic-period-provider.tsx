'use client'

import { createContext, useContext, useState } from 'react'
import { academicSessions, academicTerms } from '@/lib/data/school'

type AcademicPeriod = {
  session: string
  term: string
  setSession: (session: string) => void
  setTerm: (term: string) => void
}

const AcademicPeriodContext = createContext<AcademicPeriod | null>(null)

/** Shares the selected academic session and term across every dashboard page. */
export function AcademicPeriodProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState(academicSessions[0])
  const [term, setTerm] = useState(academicTerms[0])
  return <AcademicPeriodContext.Provider value={{ session, term, setSession, setTerm }}>{children}</AcademicPeriodContext.Provider>
}

export function useAcademicPeriod() {
  const context = useContext(AcademicPeriodContext)
  if (!context) throw new Error('useAcademicPeriod must be used inside <AcademicPeriodProvider>')
  return context
}
