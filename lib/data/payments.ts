import type { Payment } from '@/lib/types'

const S1 = { studentId: '1', student: 'Amara Okafor', admission: 'NPS/24/001' }
const S2 = { studentId: '2', student: 'Yusuf Bello', admission: 'NPS/24/014' }
const S3 = { studentId: '3', student: 'Chiamaka Eze', admission: 'NPS/24/027' }
const S4 = { studentId: '4', student: 'Daniel Adeyemi', admission: 'NPS/24/031' }
const S5 = { studentId: '5', student: 'Zainab Musa', admission: 'NPS/24/044' }
const S6 = { studentId: '6', student: 'Emeka Nwosu', admission: 'NPS/24/052' }

const current = { session: '2026/2027', term: 'First Term' }

/** Payments for the current term (2026/2027 First Term), newest first. */
export const payments: Payment[] = [
  { id: 'NPS-2026-0084', receipt: 'NPS-2026-0084', ...S1, className: 'JSS 2', amount: 65000, method: 'Bank Transfer', date: '2026-09-18', reference: 'TRF-001', recordedBy: 'Grace Adebayo', ...current },
  { id: 'NPS-2026-0083', receipt: 'NPS-2026-0083', ...S2, className: 'Primary 5', amount: 40000, method: 'Bank Deposit', date: '2026-09-18', reference: 'DEP-114', recordedBy: 'Grace Adebayo', ...current },
  { id: 'NPS-2026-0082', receipt: 'NPS-2026-0082', ...S5, className: 'JSS 3', amount: 75000, method: 'Bank Transfer', date: '2026-09-17', reference: 'TRF-002', recordedBy: 'Amina Kabir', ...current },
  { id: 'NPS-2026-0081', receipt: 'NPS-2026-0081', ...S6, className: 'Primary 6', amount: 45000, method: 'Bank Deposit', date: '2026-09-16', reference: 'DEP-109', recordedBy: 'Grace Adebayo', ...current },
  { id: 'NPS-2026-0080', receipt: 'NPS-2026-0080', ...S4, className: 'Primary 3', amount: 61000, method: 'Bank Transfer', date: '2026-09-10', reference: 'TRF-003', recordedBy: 'Amina Kabir', ...current },
  { id: 'NPS-2026-0079', receipt: 'NPS-2026-0079', ...S2, className: 'Primary 5', amount: 20000, method: 'Bank Deposit', date: '2026-09-08', reference: 'DEP-101', recordedBy: 'Grace Adebayo', ...current },
]

const t1 = { session: '2025/2026', term: 'First Term', date: '2025-09-16', method: 'Bank Transfer' }
const t2 = { session: '2025/2026', term: 'Second Term', date: '2026-01-14', method: 'Bank Deposit' }
const t3 = { session: '2025/2026', term: 'Third Term', date: '2026-04-22', method: 'Bank Transfer' }
const by = { recordedBy: 'Grace Adebayo' }

/**
 * Last session (2025/2026). Each term was paid in full, except Chiamaka (₦20,000 short)
 * and Emeka (₦15,000 short) on Third Term — those show up as arrears in Academic History.
 */
export const previousSessionPayments: Payment[] = [
  { id: 'NPS-2025-0010', receipt: 'NPS-2025-0010', ...S1, className: 'JSS 1', amount: 76500, reference: 'TRF-250010', ...t1, ...by },
  { id: 'NPS-2025-0011', receipt: 'NPS-2025-0011', ...S1, className: 'JSS 1', amount: 76500, reference: 'DEP-250011', ...t2, ...by },
  { id: 'NPS-2025-0012', receipt: 'NPS-2025-0012', ...S1, className: 'JSS 1', amount: 76500, reference: 'TRF-250012', ...t3, ...by },
  { id: 'NPS-2025-0020', receipt: 'NPS-2025-0020', ...S2, className: 'Primary 4', amount: 54500, reference: 'TRF-250020', ...t1, ...by },
  { id: 'NPS-2025-0021', receipt: 'NPS-2025-0021', ...S2, className: 'Primary 4', amount: 54500, reference: 'DEP-250021', ...t2, ...by },
  { id: 'NPS-2025-0022', receipt: 'NPS-2025-0022', ...S2, className: 'Primary 4', amount: 54500, reference: 'TRF-250022', ...t3, ...by },
  { id: 'NPS-2025-0030', receipt: 'NPS-2025-0030', ...S3, className: 'Primary 6', amount: 62000, reference: 'TRF-250030', ...t1, ...by },
  { id: 'NPS-2025-0031', receipt: 'NPS-2025-0031', ...S3, className: 'Primary 6', amount: 62000, reference: 'DEP-250031', ...t2, ...by },
  { id: 'NPS-2025-0032', receipt: 'NPS-2025-0032', ...S3, className: 'Primary 6', amount: 42000, reference: 'TRF-250032', ...t3, ...by },
  { id: 'NPS-2025-0040', receipt: 'NPS-2025-0040', ...S4, className: 'Primary 2', amount: 52000, reference: 'TRF-250040', ...t1, ...by },
  { id: 'NPS-2025-0041', receipt: 'NPS-2025-0041', ...S4, className: 'Primary 2', amount: 52000, reference: 'DEP-250041', ...t2, ...by },
  { id: 'NPS-2025-0042', receipt: 'NPS-2025-0042', ...S4, className: 'Primary 2', amount: 52000, reference: 'TRF-250042', ...t3, ...by },
  { id: 'NPS-2025-0050', receipt: 'NPS-2025-0050', ...S5, className: 'JSS 2', amount: 76500, reference: 'TRF-250050', ...t1, ...by },
  { id: 'NPS-2025-0051', receipt: 'NPS-2025-0051', ...S5, className: 'JSS 2', amount: 76500, reference: 'DEP-250051', ...t2, ...by },
  { id: 'NPS-2025-0052', receipt: 'NPS-2025-0052', ...S5, className: 'JSS 2', amount: 76500, reference: 'TRF-250052', ...t3, ...by },
  { id: 'NPS-2025-0060', receipt: 'NPS-2025-0060', ...S6, className: 'Primary 5', amount: 61000, reference: 'TRF-250060', ...t1, ...by },
  { id: 'NPS-2025-0061', receipt: 'NPS-2025-0061', ...S6, className: 'Primary 5', amount: 61000, reference: 'DEP-250061', ...t2, ...by },
  { id: 'NPS-2025-0062', receipt: 'NPS-2025-0062', ...S6, className: 'Primary 5', amount: 46000, reference: 'TRF-250062', ...t3, ...by },
]

/** Every payment ever recorded, newest first. */
export const allPayments: Payment[] = [...payments, ...previousSessionPayments].sort((a, b) => b.date.localeCompare(a.date))

export const paymentMethods = ['Bank Transfer', 'Bank Deposit']

/** Daily collection volume (% of chart height) for the collections chart. */
export const dailyCollections = [42, 58, 38, 72, 55, 84, 64, 48, 76, 92, 62, 78]
