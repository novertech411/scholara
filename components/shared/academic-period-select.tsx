'use client'

import { useAcademicPeriod } from '@/components/providers/academic-period-provider'
import { academicSessions, academicTerms } from '@/lib/data/school'

/** Session + term selectors bound to the shared academic period. */
export function AcademicPeriodSelect() {
  const { session, term, setSession, setTerm } = useAcademicPeriod()
  return (
    <>
      <div className="select-wrap">
        <label htmlFor="period-session">Session</label>
        <select id="period-session" value={session} onChange={e => setSession(e.target.value)}>
          {academicSessions.map(s => <option key={s}>{s}</option>)}
        </select>
      </div>
      <div className="select-wrap">
        <label htmlFor="period-term">Term</label>
        <select id="period-term" value={term} onChange={e => setTerm(e.target.value)}>
          {academicTerms.map(t => <option key={t}>{t}</option>)}
        </select>
      </div>
    </>
  )
}
