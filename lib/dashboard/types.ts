import type { CurrentPeriod, Payment } from '@/lib/types'

export type OwingStudent = { id: string; name: string; className: string; amount: number }

export type DashboardData = {
  period: CurrentPeriod
  totalStudents: number
  collectedTerm: number
  todayTotal: number
  todayCount: number
  outstanding: number
  studentsOwing: number
  fullyPaid: number
  assigned: number
  percentCollected: number
  /** Total collected on each day of the month, starting at the 1st. */
  daily: number[]
  monthLabel: string
  recent: Payment[]
  owing: OwingStudent[]
}
