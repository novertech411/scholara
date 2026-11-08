import 'server-only'

import type { DashboardData, OwingStudent } from '@/lib/dashboard/types'
import { dailyCollections, payments } from '@/lib/data/payments'
import { studentsWithBalance, totalCollected, totalOutstanding } from '@/lib/data/students'
import { currentPeriod } from '@/lib/data/school'
import { listRecentPayments } from '@/lib/payments/queries'
import { getPeriods } from '@/lib/periods'
import { createAdminClient } from '@/lib/supabase/admin'

/* eslint-disable @typescript-eslint/no-explicit-any -- this row is JSON built by dashboard_summary in 003_core_screens.sql */

const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

async function listTopOwing(schoolId: string): Promise<OwingStudent[]> {
  const { current, sessions } = await getPeriods(schoolId)
  const session = sessions.find(s => s.name === current?.session)
  const term = session?.terms.find(t => t.name === current?.term)
  if (!session || !term) return []

  const { data, error } = await createAdminClient()
    .rpc('term_student_balances', { p_school: schoolId, p_session: session.id, p_term: term.id })
    .eq('student_status', 'active')
    .gt('outstanding', 0)
    .order('outstanding', { ascending: false })
    .order('student_name')
    .limit(5)
  if (error) throw new Error(`term_student_balances failed: ${error.message}`)
  return (data as any[]).map(s => ({ id: s.student_id, name: s.student_name, className: s.class_name ?? 'Not enrolled', amount: Number(s.outstanding) }))
}

export async function getDashboard(schoolId: string): Promise<DashboardData> {
  const [summary, recent, owing] = await Promise.all([
    createAdminClient().rpc('dashboard_summary', { p_school: schoolId }),
    listRecentPayments(schoolId, 5),
    listTopOwing(schoolId),
  ])
  if (summary.error) throw new Error(`dashboard_summary failed: ${summary.error.message}`)

  const data = summary.data as any
  const [year, month] = String(data.today).split('-').map(Number)
  const daily = new Array<number>(new Date(year, month, 0).getDate()).fill(0)
  for (const day of data.daily) daily[Number(String(day.date).slice(8)) - 1] = Number(day.total)

  const collectedTerm = Number(data.collected_term)
  const assigned = Number(data.balances.assigned)
  return {
    period: data.period,
    totalStudents: Number(data.total_students),
    collectedTerm,
    todayTotal: Number(data.today_total),
    todayCount: Number(data.today_count),
    outstanding: Number(data.balances.outstanding),
    studentsOwing: Number(data.balances.students_owing),
    fullyPaid: Number(data.balances.fully_paid),
    assigned,
    percentCollected: assigned ? Math.min(Math.round((collectedTerm / assigned) * 100), 100) : 0,
    daily,
    monthLabel: `${monthNames[month - 1]} ${year}`,
    recent,
    owing,
  }
}

/** The figures the mock dashboard has always shown. */
export function getDemoDashboard(): DashboardData {
  return {
    period: currentPeriod,
    totalStudents: 248,
    collectedTerm: totalCollected,
    todayTotal: 150_000,
    todayCount: 4,
    outstanding: totalOutstanding,
    studentsOwing: 62,
    fullyPaid: 186,
    assigned: 42_000_000,
    percentCollected: 68,
    daily: dailyCollections.map(percent => percent * 3000),
    monthLabel: 'September 2026',
    recent: payments.slice(0, 4),
    owing: studentsWithBalance.slice(0, 4).map(s => ({ id: s.id, name: s.name, className: s.className, amount: s.fees - s.paid })),
  }
}
