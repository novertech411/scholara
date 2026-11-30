import 'server-only'

import { toBursaryTag } from '@/lib/bursaries/queries'
import { methodLabels } from '@/lib/group-payments'
import { createAdminClient } from '@/lib/supabase/admin'
import type { AcademicPeriod, AvailableStudent, GroupDetail, GroupPaymentSummary, GroupReceipt, GroupSummary } from '@/lib/groups/types'

/* eslint-disable @typescript-eslint/no-explicit-any -- these rows are JSON built by the functions in 002_payment_groups.sql */

async function rpc<T>(name: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await createAdminClient().rpc(name, args)
  if (error) throw new Error(`${name} failed: ${error.message}`)
  return data as T
}

const toPaymentSummary = (row: any): GroupPaymentSummary => ({
  id: row.id,
  reference: row.reference_number,
  groupName: row.group_name,
  total: Number(row.total_amount),
  method: methodLabels[row.payment_method] ?? row.payment_method,
  date: row.payment_date,
  recordedBy: row.recorded_by_name,
  studentCount: Number(row.student_count),
})

export async function listGroups(schoolId: string): Promise<{ period: AcademicPeriod; groups: GroupSummary[] }> {
  const data = await rpc<any>('list_payment_groups', { p_school: schoolId })
  return {
    period: data.period,
    groups: data.groups.map((g: any) => ({
      id: g.id,
      name: g.name,
      description: g.description,
      memberCount: Number(g.member_count),
      totalOutstanding: Number(g.total_outstanding),
      bursary: toBursaryTag(g.bursary),
    })),
  }
}

export async function listGroupPayments(schoolId: string): Promise<GroupPaymentSummary[]> {
  const rows = await rpc<any[]>('list_group_payments', { p_school: schoolId })
  return rows.map(toPaymentSummary)
}

export async function getGroup(schoolId: string, groupId: string): Promise<GroupDetail | null> {
  const data = await rpc<any>('payment_group_detail', { p_school: schoolId, p_group: groupId })
  if (!data) return null
  return {
    id: data.id,
    name: data.name,
    description: data.description,
    period: data.period,
    totalOutstanding: Number(data.total_outstanding),
    payments: data.payments.map(toPaymentSummary),
    bursary: toBursaryTag(data.bursary),
    members: data.members.map((m: any) => ({
      studentId: m.student_id,
      name: m.student_name,
      admission: m.admission_number,
      className: m.class_name,
      fees: Number(m.fees),
      paid: Number(m.paid),
      outstanding: Number(m.outstanding),
      standardFees: Number(m.standard_fees),
      termBursary: m.term_bursary_name ? { name: m.term_bursary_name, mode: m.term_bursary_mode, value: Number(m.term_bursary_value) } : null,
      bursaryDiscount: Number(m.bursary_discount),
      bursary: toBursaryTag(m.bursary),
    })),
  }
}

export async function listAvailableStudents(schoolId: string): Promise<AvailableStudent[]> {
  const rows = await rpc<any[]>('students_available_for_group', { p_school: schoolId })
  return rows.map(s => ({
    studentId: s.student_id,
    name: s.student_name,
    admission: s.admission_number,
    className: s.class_name,
    outstanding: Number(s.outstanding),
  }))
}

export async function getGroupReceipt(schoolId: string, paymentId: string): Promise<GroupReceipt | null> {
  const data = await rpc<any>('group_payment_receipt', { p_school: schoolId, p_payment: paymentId })
  if (!data) return null
  return {
    id: data.id,
    groupId: data.group_id,
    groupName: data.group_name,
    reference: data.reference_number,
    total: Number(data.total_amount),
    method: methodLabels[data.payment_method] ?? data.payment_method,
    date: data.payment_date,
    transactionReference: data.transaction_reference,
    notes: data.notes,
    session: data.session,
    term: data.term,
    recordedBy: data.recorded_by_name,
    recordedAt: data.created_at,
    allocations: data.allocations.map((a: any) => ({
      studentId: a.student_id,
      name: a.student_name,
      className: a.class_name,
      receipt: a.receipt_number,
      amount: Number(a.amount),
      balanceBefore: Number(a.balance_before),
      balanceAfter: Number(a.balance_after),
    })),
  }
}

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export const isUuid = (value: unknown): value is string => typeof value === 'string' && uuidPattern.test(value)
