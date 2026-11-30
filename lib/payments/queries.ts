import 'server-only'

import { methodLabels } from '@/lib/group-payments'
import { isUuid } from '@/lib/groups/queries'
import { hasPaymentFilters, PAGE_SIZE, type PayableStudent, type PaymentFilters, type PaymentPage, type PaymentReceipt } from '@/lib/payments/types'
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

/** PostgREST order for each sort on the Payments page. Every one ends on unique columns, so pages never overlap. */
const paymentOrders: Record<string, { column: string; ascending: boolean }[]> = {
  date_desc: [{ column: 'payment_date', ascending: false }, { column: 'created_at', ascending: false }],
  date_asc: [{ column: 'payment_date', ascending: true }, { column: 'created_at', ascending: true }],
  amount_desc: [{ column: 'amount', ascending: false }, { column: 'payment_date', ascending: false }],
  amount_asc: [{ column: 'amount', ascending: true }, { column: 'payment_date', ascending: false }],
  name: [{ column: 'student_name', ascending: true }, { column: 'payment_date', ascending: false }],
}

/** Names, admission numbers, receipt numbers and bank references. Words must appear in order. */
function paymentSearchFilter(text: string) {
  const words = text.slice(0, 100).replace(/[*%_\\"(),]/g, ' ').trim().split(/\s+/).filter(Boolean)
  if (!words.length) return null
  const pattern = `*${words.join('*')}*`
  return ['student_name', 'admission_number', 'receipt_number', 'transaction_reference'].map(column => `${column}.ilike."${pattern}"`).join(',')
}

export async function listPayments(schoolId: string, filters: PaymentFilters): Promise<PaymentPage> {
  let query = createAdminClient().rpc('payment_list_rows', { p_school: schoolId }, { count: 'exact' })
  const search = paymentSearchFilter(filters.q)
  if (search) query = query.or(search)
  if (filters.className) query = query.eq('class_name', filters.className)
  if (isUuid(filters.bursaryType)) query = query.eq('bursary_type_id', filters.bursaryType)
  if (filters.status === 'paid') query = query.eq('term_outstanding', 0)
  if (filters.status === 'owing') query = query.gt('term_outstanding', 0)
  if (filters.method) query = query.eq('payment_method', filters.method)
  if (filters.type === 'group') query = query.not('group_name', 'is', null)
  if (filters.type === 'individual') query = query.is('group_name', null)
  if (filters.from) query = query.gte('payment_date', filters.from)
  if (filters.to) query = query.lte('payment_date', filters.to)
  const periodId = filters.period.slice(2)
  if (isUuid(periodId)) query = query.eq(filters.period.startsWith('s:') ? 'session_id' : 'term_id', periodId)

  for (const { column, ascending } of paymentOrders[filters.sort] ?? paymentOrders.date_desc) query = query.order(column, { ascending })
  const from = (filters.page - 1) * PAGE_SIZE
  const { data, error, count } = await query.order('receipt_number', { ascending: filters.sort === 'date_asc' }).range(from, from + PAGE_SIZE - 1)
  if (error) throw new Error(`payment_list_rows failed: ${error.message}`)

  const rows = data as any[]
  return {
    rows: rows.map(toPayment),
    total: count ?? 0,
    allTotal: rows.length ? Number(rows[0].all_count) : hasPaymentFilters(filters) ? null : (count ?? 0),
    page: filters.page,
    pageSize: PAGE_SIZE,
  }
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
