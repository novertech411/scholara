'use server'

import { revalidatePath } from 'next/cache'
import { callRpc, GENERIC_ERROR, guard, readDate } from '@/lib/action-helpers'
import { requireStaffOrDemo } from '@/lib/auth'
import { parseAmount } from '@/lib/group-payments'
import { isUuid } from '@/lib/groups/queries'
import type { ActionResult } from '@/lib/groups/types'
import { searchDemoStudents } from '@/lib/payments/demo'
import { getPaymentReceipt, searchPayableStudents } from '@/lib/payments/queries'
import type { PayableStudent, PaymentContext, PaymentReceipt } from '@/lib/payments/types'
import { getPeriods, getDemoPeriods } from '@/lib/periods'
import { getOutstandingBalance, getAmountPaid, getStudentFeeBreakdown } from '@/lib/student-finance'
import { getDemoStudentProfile } from '@/lib/students/demo'
import { getStudentProfile } from '@/lib/students/queries'

const LOAD_ERROR = 'Could not load this. Please check your connection and try again.'

export async function searchStudentsForPayment(text: string): Promise<ActionResult<PayableStudent[]>> {
  const staff = await requireStaffOrDemo()
  if (typeof text !== 'string') return { ok: false, error: LOAD_ERROR }
  try {
    return { ok: true, data: staff ? await searchPayableStudents(staff.schoolId, text) : searchDemoStudents(text) }
  } catch (error) {
    console.error(error)
    return { ok: false, error: LOAD_ERROR }
  }
}

export async function getPaymentContext(studentId: string): Promise<ActionResult<PaymentContext>> {
  const staff = await requireStaffOrDemo()
  if (staff && !isUuid(studentId)) return { ok: false, error: LOAD_ERROR }
  try {
    const profile = staff ? await getStudentProfile(staff.schoolId, studentId) : getDemoStudentProfile(studentId)
    const { current } = staff ? await getPeriods(staff.schoolId) : getDemoPeriods()
    if (!profile) return { ok: false, error: 'This student could not be found. Search for them again.' }
    if (!current) return { ok: false, error: 'No current session and term are set, so a payment cannot be recorded.' }

    const { student } = profile
    const enrollment = profile.enrollments.find(e => e.session === current.session)
    return {
      ok: true,
      data: {
        student: { studentId: student.id, name: student.name, admission: student.admission, className: enrollment?.className ?? null, outstanding: getOutstandingBalance(profile, current.session, current.term) },
        session: current.session,
        term: current.term,
        breakdown: getStudentFeeBreakdown(profile, current.session, current.term),
        paid: getAmountPaid(profile, current.session, current.term),
      },
    }
  } catch (error) {
    console.error(error)
    return { ok: false, error: LOAD_ERROR }
  }
}

export type RecordPaymentInput = {
  studentId: string
  /** Generated once per form, so a double tap or retry cannot record the money twice. */
  requestId: string
  amount: string
  method: string
  date: string
  transactionReference: string
  notes: string
}

export async function recordPayment(input: RecordPaymentInput): Promise<ActionResult<PaymentReceipt>> {
  const { staff, error } = await guard('recordPayments')
  if (!staff) return { ok: false, error }

  const { studentId, requestId, amount, method, date, transactionReference, notes } = input ?? {}
  if (!isUuid(studentId)) return { ok: false, error: 'Choose a student first.' }
  if (!isUuid(requestId)) return { ok: false, error: GENERIC_ERROR }

  const parsed = typeof amount === 'string' ? parseAmount(amount) : null
  if (!parsed) return { ok: false, error: 'Enter the amount received.' }
  if (!readDate(date)) return { ok: false, error: 'Enter the payment date.' }
  if (typeof transactionReference !== 'string' || transactionReference.length > 120) return { ok: false, error: 'The bank reference is too long. Use 120 characters or fewer.' }
  if (typeof notes !== 'string' || notes.length > 500) return { ok: false, error: 'The note is too long. Use 500 characters or fewer.' }

  const result = await callRpc<string>('record_payment', {
    p_school: staff.schoolId,
    p_student: studentId,
    p_amount: parsed,
    p_method: method,
    p_date: date,
    p_transaction_reference: transactionReference,
    p_notes: notes,
    p_staff: staff.id,
    p_request_id: requestId,
  })
  if (!result.ok) return result

  revalidatePath('/dashboard', 'layout')

  // The money is saved from here on, so a failure must not read as "nothing was saved".
  const saved = 'The payment was saved, but its receipt could not be shown. You can find it on the Payments page.'
  try {
    const receipt = await getPaymentReceipt(staff.schoolId, result.data)
    return receipt ? { ok: true, data: receipt } : { ok: false, error: saved }
  } catch (readError) {
    console.error(readError)
    return { ok: false, error: saved }
  }
}
