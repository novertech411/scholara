'use server'

import { revalidatePath } from 'next/cache'
import { callRpc, GENERIC_ERROR, guard, readDate, readText, schoolToday } from '@/lib/action-helpers'
import { requireStaffOrDemo } from '@/lib/auth'
import { parseAmount } from '@/lib/group-payments'
import { isUuid } from '@/lib/groups/queries'
import type { ActionResult } from '@/lib/groups/types'
import { searchGuardians } from '@/lib/students/queries'
import { adjustmentTypeValues, type GuardianMatch, type StudentFormValues } from '@/lib/students/types'

const refresh = () => revalidatePath('/dashboard', 'layout')

/** Checks the form and builds the two JSON objects the database functions take. */
function readStudentForm(values: StudentFormValues) {
  const firstName = readText(values?.firstName, 80)
  const lastName = readText(values?.lastName, 80)
  const middleName = readText(values?.middleName, 80)
  const admission = readText(values?.admission, 40)
  if (!firstName || !lastName) return { error: 'Enter the student\'s first and last name.' }
  if (middleName === null) return { error: 'The middle name is too long.' }
  if (!admission) return { error: 'Enter the admission number.' }
  if (values.gender && !['male', 'female'].includes(values.gender)) return { error: 'Choose the student\'s gender.' }
  if (!['new', 'transfer', 'promoted', 'repeated'].includes(values.admissionType)) return { error: GENERIC_ERROR }
  if (values.classId && !isUuid(values.classId)) return { error: 'Choose a class for this student.' }

  if (values.dateOfBirth && !readDate(values.dateOfBirth)) return { error: 'Check the date of birth.' }
  if (values.dateOfBirth > schoolToday()) return { error: 'The date of birth cannot be in the future.' }
  if (values.dateOfAdmission && !readDate(values.dateOfAdmission)) return { error: 'Check the admission date.' }

  const guardian = values.guardian
  const fullName = readText(guardian?.fullName, 120)
  const phone = readText(guardian?.phone, 30)
  const email = readText(guardian?.email, 200)
  const address = readText(guardian?.address, 300)
  if (!fullName || !phone) return { error: 'Enter the guardian\'s name and phone number.' }
  if (email === null || address === null) return { error: 'The guardian\'s email or address is too long.' }
  if (email && !/^\S+@\S+\.\S+$/.test(email)) return { error: 'Check the guardian\'s email address.' }
  if (guardian.id && !isUuid(guardian.id)) return { error: GENERIC_ERROR }

  return {
    student: {
      first_name: firstName,
      last_name: lastName,
      middle_name: middleName,
      admission_number: admission,
      gender: values.gender,
      date_of_birth: values.dateOfBirth,
      date_of_admission: values.dateOfAdmission,
      status: values.status,
      class_id: values.classId,
      admission_type: values.admissionType,
    },
    guardian: { id: guardian.id, full_name: fullName, phone, email, address, relationship: guardian.relationship },
  }
}

export async function createStudent(values: StudentFormValues): Promise<ActionResult<string>> {
  const { staff, error } = await guard('manageStudents')
  if (!staff) return { ok: false, error }
  const form = readStudentForm(values)
  if (form.error !== undefined) return { ok: false, error: form.error }
  if (!values.classId) return { ok: false, error: 'Choose a class for this student.' }

  const result = await callRpc<string>('create_student', { p_school: staff.schoolId, p_student: form.student, p_guardian: form.guardian })
  if (result.ok) refresh()
  return result
}

export async function updateStudent(studentId: string, values: StudentFormValues): Promise<ActionResult> {
  const { staff, error } = await guard('manageStudents')
  if (!staff) return { ok: false, error }
  if (!isUuid(studentId)) return { ok: false, error: GENERIC_ERROR }
  const form = readStudentForm(values)
  if (form.error !== undefined) return { ok: false, error: form.error }

  const result = await callRpc<undefined>('update_student', { p_school: staff.schoolId, p_id: studentId, p_student: form.student, p_guardian: form.guardian })
  if (result.ok) refresh()
  return result
}

export async function findGuardians(text: string): Promise<ActionResult<GuardianMatch[]>> {
  const staff = await requireStaffOrDemo()
  // Demo mode has no shared guardian records to find.
  if (!staff) return { ok: true, data: [] }
  if (typeof text !== 'string') return { ok: true, data: [] }
  try {
    return { ok: true, data: await searchGuardians(staff.schoolId, text) }
  } catch (error) {
    console.error(error)
    return { ok: false, error: 'Could not search guardians. You can still enter the details below.' }
  }
}

export type AdjustmentInput = {
  studentId: string
  /** Generated once per form, so a double tap or retry cannot apply the discount twice. */
  requestId: string
  /** Empty for the whole bill. */
  categoryId: string
  sessionId: string
  termId: string
  type: string
  amount: string
  reason: string
}

export async function addFeeAdjustment(input: AdjustmentInput): Promise<ActionResult<string>> {
  const { staff, error } = await guard('addAdjustments')
  if (!staff) return { ok: false, error }

  const { studentId, requestId, categoryId, sessionId, termId, type, amount, reason } = input ?? {}
  if (!isUuid(studentId) || !isUuid(requestId) || !isUuid(sessionId) || !isUuid(termId)) return { ok: false, error: GENERIC_ERROR }
  if (categoryId && !isUuid(categoryId)) return { ok: false, error: GENERIC_ERROR }
  const parsed = typeof amount === 'string' ? parseAmount(amount) : null
  if (!parsed) return { ok: false, error: 'Enter a discount amount greater than ₦0.' }
  const cleanReason = readText(reason, 500)
  if (!cleanReason) return { ok: false, error: 'Give a reason so the adjustment can be audited later.' }

  const result = await callRpc<string>('add_fee_adjustment', {
    p_school: staff.schoolId,
    p_student: studentId,
    p_category: categoryId || null,
    p_session: sessionId,
    p_term: termId,
    p_type: adjustmentTypeValues[type] ?? type,
    p_amount: parsed,
    p_reason: cleanReason,
    p_staff: staff.id,
    p_request_id: requestId,
  })
  if (result.ok) refresh()
  return result
}
