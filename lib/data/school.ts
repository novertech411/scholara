export const school = {
  name: 'Northbridge',
  fullName: 'Northbridge Preparatory School',
  tagline: 'Raising nobles, making leaders.',
}

export const currentUser = {
  name: 'Grace Adebayo',
  firstName: 'Grace',
  initials: 'GA',
  role: 'School Accountant',
  shortRole: 'Accountant',
}

export const academicSessions = ['2026/2027', '2025/2026', '2027/2028']
export const academicTerms = ['First Term', 'Second Term', 'Third Term']

/** The session and term the school is in right now. */
export const currentPeriod = { session: '2026/2027', term: 'First Term' }

/** Terms that have been billed so far in a session (past sessions: all three). */
export const billedTerms = (session: string) => {
  if (session === currentPeriod.session) return academicTerms.slice(0, academicTerms.indexOf(currentPeriod.term) + 1)
  return session < currentPeriod.session ? academicTerms : []
}

/** Calendar span of each academic session (ISO dates). */
export const sessionDateRanges: Record<string, { from: string; to: string }> = {
  '2025/2026': { from: '2025-09-01', to: '2026-07-31' },
  '2026/2027': { from: '2026-09-01', to: '2027-07-31' },
  '2027/2028': { from: '2027-09-01', to: '2028-07-31' },
}
