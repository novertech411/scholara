import 'server-only'

import { methodLabels } from '@/lib/group-payments'
import { PAGE_SIZE, type PayableStudent, type PaymentPage, type PaymentReceipt } from '@/lib/payments/types'
import { getPeriods } from '@/lib/periods'
import { createAdminClient } from '@/lib/supabase/admin'
import type { Payment } from '@/lib/types'

/* eslint-disable @typescript-eslint/no-explicit-any -- these rows come from the functions in 003_core_screens.sql */

export const toPayment = (row: any): Payment => ({
  id: row.id,
  receipt: row.receipt_number,
  studentId: row.student_id,
  student: row.student_name,
  admission: row.admission_number,
  className: row.class_name ?? '—',
  amount: Number(row.amount),
  method: methodLabels[row.payment_method] ?? row.payment_method,
  date: row.payment_date,
  reference: row.transaction_reference ?? '',
  recordedBy: row.recorded_by_name,
  session: row.session_name,
  term: row.term_name,
  groupName: row.group_name,
})

const newestFirst = <T extends { order: (column: string, options: { ascending: boolean }) => T }>(query: T) =>
  query.order('payment_date', { ascending: false }).order('created_at', { ascending: false }).order('receipt_number', { ascending: false })

export async function listPayments(schoolId: string, page: number): Promise<PaymentPage> {
  const from = (page - 1) * PAGE_SIZE
  const { data, error, count } = await newestFirst(createAdminClient().rpc('payment_rows', { p_school: schoolId }, { count: 'exact' })).range(from, from + PAGE_SIZE - 1)
  if (error) throw new Error(`payment_rows failed: ${error.message}`)
  return { rows: (data as any[]).map(toPayment), total: count ?? 0, page, pageSize: PAGE_SIZE }
}

export async function listRecentPayments(schoolId: string, limit: number): Promise<Payment[]> {
  const { data, error } = await newestFirst(createAdminClient().rpc('payment_rows', { p_school: schoolId })).limit(limit)
  if (error) throw new Error(`payment_rows failed: ${error.message}`)
  return (data as any[]).map(toPayment)
}

export async function listStudentPayments(schoolId: string, studentId: string): Promise<Payment[]> {
  const { data, error } = await newestFirst(createAdminClient().rpc('payment_rows', { p_school: schoolId }).eq('student_id', studentId))
  if (error) throw new Error(`payment_rows failed: ${error.message}`)
  return (data as any[]).map(toPayment)
}

export async function getPaymentReceipt(schoolId: string, paymentId: string): Promise<PaymentReceipt | null> {
  const { data, error } = await createAdminClient().rpc('payment_receipt', { p_school: schoolId, p_payment: paymentId })
  if (error) throw new Error(`payment_receipt failed: ${error.message}`)
  if (!data) return null
  return {
    payment: toPayment(data),
    termFees: Number(data.term_fees),
    paidToDate: Number(data.paid_to_date),
    balanceBefore: Number(data.balance_before),
    balance: Number(data.balance_after),
  }
}

/** A PostgREST filter for names and admission numbers. Words must appear in order. */
export function studentSearchFilter(text: string) {
  const words = text.replace(/[*%_\\"(),]/g, ' ').trim().split(/\s+/).filter(Boolean)
  if (!words.length) return null
  const pattern = `*${words.join('*')}*`
  return `student_name.ilike."${pattern}",admission_number.ilike."${pattern}"`
}

export async function searchPayableStudents(schoolId: string, text: string): Promise<PayableStudent[]> {
  const filter = studentSearchFilter(text.slice(0, 100))
  if (!filter) return []
  const { current, sessions } = await getPeriods(schoolId)
  const session = sessions.find(s => s.name === current?.session)
  const term = session?.terms.find(t => t.name === current?.term)
  if (!session || !term) return []

  const { data, error } = await createAdminClient()
    .rpc('term_student_balances', { p_school: schoolId, p_session: session.id, p_term: term.id })
    .or(filter)
    .order('student_name')
    .limit(15)
  if (error) throw new Error(`term_student_balances failed: ${error.message}`)
  return (data as any[]).map(s => ({
    studentId: s.student_id,
    name: s.student_name,
    admission: s.admission_number,
    className: s.class_name,
    outstanding: Number(s.outstanding),
  }))
}
