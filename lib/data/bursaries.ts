import type { BursaryAppliesTo, BursaryMode, TermBursary } from '@/lib/types'

/*
 * Mock bursaries. Chiamaka (student 3) has the Tuition Scholarship, so her First Term
 * 2026/2027 fees in students.ts are ₦85,000 − ₦25,000 = ₦60,000. Update both together.
 */

export const bursaryTypes: { id: string; name: string; mode: BursaryMode; value: number; appliesTo: BursaryAppliesTo; itemIds: string[]; color: string }[] = [
  { id: 'staff-child', name: 'Staff Child', mode: 'percentage', value: 50, appliesTo: 'all_fees', itemIds: [], color: '#16a34a' },
  { id: 'tuition-scholarship', name: 'Tuition Scholarship', mode: 'fixed', value: 25000, appliesTo: 'specific_items', itemIds: ['Tuition Fee'], color: '#2563eb' },
  { id: 'orphan-support', name: 'Orphan Support', mode: 'percentage', value: 100, appliesTo: 'all_fees', itemIds: [], color: '#9333ea' },
]

/** Who has which bursary now. */
export const studentBursaries: { studentId: string; typeId: string; source: 'individual' | 'group' }[] = [
  { studentId: '3', typeId: 'tuition-scholarship', source: 'individual' },
]

/** The bursary each term had. Item ids are fee category names in demo mode. */
export const termBursaries: (TermBursary & { studentId: string; typeId: string })[] = [
  { studentId: '3', typeId: 'tuition-scholarship', session: '2026/2027', term: 'First Term', name: 'Tuition Scholarship', mode: 'fixed', value: 25000, appliesTo: 'specific_items', itemIds: ['Tuition Fee'] },
]
