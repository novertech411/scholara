import type { BursaryMode, BursaryTag } from '@/lib/types'

export type AcademicPeriod = { session: string; term: string } | null

export type GroupSummary = {
  id: string
  name: string
  description: string | null
  memberCount: number
  totalOutstanding: number
  bursary: BursaryTag | null
}

export type GroupMember = {
  studentId: string
  name: string
  admission: string
  className: string | null
  /** This term's fees after every discount. */
  fees: number
  paid: number
  outstanding: number
  /** This term's fees before any discount. */
  standardFees: number
  /** The bursary this term was billed with, and what it took off. */
  termBursary: { name: string; mode: BursaryMode; value: number } | null
  bursaryDiscount: number
  /** The student's bursary now, for the tag. */
  bursary: BursaryTag | null
}

export type AvailableStudent = Pick<GroupMember, 'studentId' | 'name' | 'admission' | 'className' | 'outstanding'>

export type GroupPaymentSummary = {
  id: string
  reference: string
  groupName: string
  total: number
  method: string
  date: string
  recordedBy: string
  studentCount: number
}

export type GroupDetail = {
  id: string
  name: string
  description: string | null
  period: AcademicPeriod
  members: GroupMember[]
  totalOutstanding: number
  payments: GroupPaymentSummary[]
  bursary: BursaryTag | null
}

export type GroupReceipt = {
  id: string
  groupId: string | null
  groupName: string
  reference: string
  total: number
  method: string
  date: string
  transactionReference: string | null
  notes: string | null
  session: string
  term: string
  recordedBy: string
  /** When it was saved, as an ISO timestamp. */
  recordedAt: string
  allocations: {
    studentId: string
    name: string
    className: string | null
    receipt: string
    amount: number
    balanceBefore: number
    balanceAfter: number
  }[]
}

export type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; error: string }
