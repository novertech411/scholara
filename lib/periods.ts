import 'server-only'

import { unstable_cache } from 'next/cache'
import { cache } from 'react'
import { sessionDateRanges, currentPeriod } from '@/lib/data/school'
import { sessionHistory } from '@/lib/data/fee-structure'
import { createAdminClient } from '@/lib/supabase/admin'
import { termNames, type Periods, type SessionOption } from '@/lib/types'

const statusLabels: Record<string, SessionOption['status']> = { completed: 'Completed', current: 'Current', upcoming: 'Upcoming' }

/* eslint-disable @typescript-eslint/no-explicit-any -- embedded terms are untyped */
async function loadPeriods(schoolId: string): Promise<Periods> {
  const { data, error } = await createAdminClient()
    .from('academic_sessions')
    .select('id, name, start_date, end_date, is_current, status, terms(id, name, start_date, end_date, is_current)')
    .eq('school_id', schoolId)
    .order('start_date')
  if (error) throw new Error(`academic_sessions failed: ${error.message}`)

  const options: SessionOption[] = (data as any[]).map(s => ({
    id: s.id,
    name: s.name,
    startDate: s.start_date,
    endDate: s.end_date,
    isCurrent: s.is_current,
    status: statusLabels[s.status] ?? 'Upcoming',
    terms: (s.terms as any[])
      .map(t => ({ id: t.id, name: t.name, startDate: t.start_date, endDate: t.end_date, isCurrent: t.is_current }))
      .sort((x, y) => x.startDate.localeCompare(y.startDate)),
  }))
  return { sessions: options, current: currentOf(options) }
}

export const periodsTag = (schoolId: string) => `periods:${schoolId}`

/**
 * The school's sessions and terms, oldest first, and which one is current. Every page needs
 * them and they rarely change, so they are cached between requests. The Fee Structure actions
 * clear the cache; a change made directly in the database shows within five minutes.
 */
export const getPeriods = cache((schoolId: string) =>
  unstable_cache(loadPeriods, ['school-periods'], { tags: [periodsTag(schoolId)], revalidate: 300 })(schoolId),
)

function currentOf(sessions: SessionOption[]): Periods['current'] {
  const session = sessions.find(s => s.isCurrent)
  const term = session?.terms.find(t => t.isCurrent)
  return session && term ? { session: session.name, term: term.name } : null
}

/** Mock calendar. Ids are the names, since demo mode has no database rows. */
export function getDemoPeriods(): Periods {
  const sessions: SessionOption[] = sessionHistory.map(s => {
    const range = sessionDateRanges[s.name]
    const year = Number(s.name.slice(0, 4))
    const spans = [[`${year}-09-14`, `${year}-12-11`], [`${year + 1}-01-11`, `${year + 1}-04-01`], [`${year + 1}-04-19`, `${year + 1}-07-23`]]
    const isCurrent = s.name === currentPeriod.session
    return {
      id: s.name,
      name: s.name,
      startDate: range.from,
      endDate: range.to,
      isCurrent,
      status: s.status,
      terms: termNames.map((name, i) => ({ id: `${s.name}|${name}`, name, startDate: spans[i][0], endDate: spans[i][1], isCurrent: isCurrent && name === currentPeriod.term })),
    }
  })
  return { sessions, current: currentPeriod }
}
