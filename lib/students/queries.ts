import 'server-only'

import { unstable_cache } from 'next/cache'
import { cache } from 'react'
import { listBursaryTypes, toBursaryTag } from '@/lib/bursaries/queries'
import type { FilterOption } from '@/lib/bursaries/types'
import { isUuid } from '@/lib/groups/queries'
import { listStudentPayments, studentSearchFilter } from '@/lib/payments/queries'
import { getPeriods } from '@/lib/periods'
import { getPaymentStatus } from '@/lib/student-finance'
import { STUDENT_PAGE_SIZE, type GuardianMatch, type StudentFilters, type StudentPage, type StudentProfileData } from '@/lib/students/types'
import { createAdminClient } from '@/lib/supabase/admin'
import { TOTAL_FEES, type AdjustmentType, type ClassOption, type EnrollmentStatus, type Guardian } from '@/lib/types'

/* eslint-disable @typescript-eslint/no-explicit-any -- these rows come from the functions in 002 and 003 */

const studentStatusLabels: Record<string, EnrollmentStatus> = { active: 'Active', graduated: 'Completed', withdrawn: 'Withdrawn', transferred: 'Transferred' }
const enrollmentLabels: Record<string, EnrollmentStatus> = { active: 'Active', completed: 'Completed', withdrawn: 'Withdrawn', transferred: 'Transferred' }
const adjustmentLabels: Record<string, AdjustmentType> = { scholarship: 'Scholarship', sibling_discount: 'Sibling Discount', bursary: 'Bursary', other: 'Other' }

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

const toGuardian = (g: any, relationship: string): Guardian => ({
  name: g.full_name,
  relationship: capitalize(relationship),
  phone: g.phone,
  email: g.email ?? undefined,
  address: g.address ?? undefined,
})

async function loadClassOptions(schoolId: string): Promise<ClassOption[]> {
  const { data, error } = await createAdminClient()
    .from('classes')
    .select('id, name')
    .eq('school_id', schoolId)
    .eq('is_active', true)
    .order('sort_order')
  if (error) throw new Error(`classes failed: ${error.message}`)
  return data
}

export const classesTag = (schoolId: string) => `classes:${schoolId}`

/** Cached like the periods: the Fee Structure actions clear it when a class changes. */
export const listClassOptions = cache((schoolId: string) =>
  unstable_cache(loadClassOptions, ['school-classes'], { tags: [classesTag(schoolId)], revalidate: 300 })(schoolId),
)

/** Each student's main guardian. */
async function primaryGuardians(studentIds: string[]): Promise<Map<string, Guardian>> {
  const found = new Map<string, Guardian>()
  if (!studentIds.length) return found

  const { data, error } = await createAdminClient()
    .from('student_guardians')
    .select('student_id, relationship, is_primary, guardians(full_name, phone, email, address)')
    .in('student_id', studentIds)
    .order('is_primary', { ascending: true })
  if (error) throw new Error(`student_guardians failed: ${error.message}`)

  // Primary links sort last, so they overwrite any other guardian for that student.
  for (const link of data as any[]) {
    if (link.guardians) found.set(link.student_id, toGuardian(link.guardians, link.relationship))
  }
  return found
}

/** Payment groups for the Students filter. */
async function listGroupOptions(schoolId: string): Promise<FilterOption[]> {
  const { data, error } = await createAdminClient().from('payment_groups').select('id, name').eq('school_id', schoolId).order('name')
  if (error) throw new Error(`payment_groups failed: ${error.message}`)
  return data.map(g => ({ value: g.id, label: g.name }))
}

/** PostgREST order for each sort on the Students page. Every one ends on a unique column, so pages never overlap. */
const studentOrders: Record<string, { column: string; ascending: boolean }[]> = {
  name: [{ column: 'student_name', ascending: true }],
  name_desc: [{ column: 'student_name', ascending: false }],
  owing_desc: [{ column: 'outstanding', ascending: false }, { column: 'student_name', ascending: true }],
  owing_asc: [{ column: 'outstanding', ascending: true }, { column: 'student_name', ascending: true }],
  class: [{ column: 'class_order', ascending: true }, { column: 'student_name', ascending: true }],
}

export async function listStudents(schoolId: string, filters: StudentFilters): Promise<StudentPage> {
  const [{ current, sessions }, classes] = await Promise.all([getPeriods(schoolId), listClassOptions(schoolId)])
  const session = sessions.find(s => s.name === current?.session)
  const term = session?.terms.find(t => t.name === current?.term)

  let query = createAdminClient().rpc(
    'student_list_rows',
    { p_school: schoolId, p_session: session?.id ?? null, p_term: term?.id ?? null },
    { count: 'exact' },
  )
  const search = studentSearchFilter(filters.q.slice(0, 100))
  if (search) query = query.or(search)
  if (filters.className) query = query.eq('class_name', filters.className)
  if (filters.bursary === 'with') query = isUuid(filters.bursaryType) ? query.eq('bursary_type_id', filters.bursaryType) : query.not('bursary_type_id', 'is', null)
  if (filters.bursary === 'without') query = query.is('bursary_type_id', null)
  if (isUuid(filters.group)) query = query.eq('group_id', filters.group)
  if (filters.status === 'fully_paid') query = query.eq('outstanding', 0).gt('fees', 0)
  if (filters.status === 'partially_paid') query = query.gt('paid', 0).gt('outstanding', 0)
  if (filters.status === 'unpaid') query = query.eq('paid', 0)

  for (const { column, ascending } of studentOrders[filters.sort] ?? studentOrders.name) query = query.order(column, { ascending, nullsFirst: false })
  const from = (filters.page - 1) * STUDENT_PAGE_SIZE
  const [{ data, error, count }, bursaryTypes, groups] = await Promise.all([
    query.order('student_id').range(from, from + STUDENT_PAGE_SIZE - 1),
    listBursaryTypes(schoolId),
    listGroupOptions(schoolId),
  ])
  if (error) throw new Error(`student_list_rows failed: ${error.message}`)

  const rows = data as any[]
  const guardians = await primaryGuardians(rows.map(r => r.student_id))
  const unfiltered = !filters.q.trim() && !filters.className && !filters.bursary && !filters.group && !filters.status
  return {
    total: count ?? 0,
    allTotal: rows.length ? Number(rows[0].all_count) : unfiltered ? (count ?? 0) : null,
    page: filters.page,
    pageSize: STUDENT_PAGE_SIZE,
    classes,
    bursaryTypes: bursaryTypes.map(t => ({ value: t.id, label: t.name })),
    groups,
    rows: rows.map(r => {
      const fees = Number(r.fees)
      const paid = Number(r.paid)
      return {
        id: r.student_id,
        name: r.student_name,
        admission: r.admission_number,
        className: r.class_name ?? 'Not enrolled',
        enrollmentStatus: studentStatusLabels[r.student_status] ?? 'Active',
        guardian: guardians.get(r.student_id) ?? null,
        fees,
        paid,
        status: getPaymentStatus(fees, paid),
        bursary: r.bursary_type_id
          ? { typeId: r.bursary_type_id, name: r.bursary_name, mode: r.bursary_mode, value: Number(r.bursary_value), color: r.bursary_color, source: r.bursary_source }
          : null,
        groupName: r.group_name,
      }
    }),
  }
}

/** Null if the student is not this school's. Cached so a page and its title share one read. */
export const getStudentProfile = cache(async (schoolId: string, studentId: string): Promise<StudentProfileData | null> => {
  const [{ data, error }, { sessions, current }, payments] = await Promise.all([
    createAdminClient().rpc('student_profile', { p_school: schoolId, p_student: studentId }),
    getPeriods(schoolId),
    listStudentPayments(schoolId, studentId),
  ])
  if (error) throw new Error(`student_profile failed: ${error.message}`)
  if (!data) return null

  const primary = data.guardians[0]
  const currentEnrollment = data.enrollments.find((e: any) => e.session_name === current?.session)
  const name = `${data.first_name} ${data.last_name}`.trim()

  return {
    student: {
      id: data.id,
      name,
      admission: data.admission_number,
      className: currentEnrollment?.class_name ?? 'Not enrolled',
      enrollmentStatus: studentStatusLabels[data.status] ?? 'Active',
      guardian: primary ? toGuardian(primary, primary.relationship) : null,
    },
    enrollments: data.enrollments.map((e: any) => ({ studentId: data.id, session: e.session_name, className: e.class_name, status: enrollmentLabels[e.status] ?? 'Active' })),
    feeItems: data.fee_items.map((f: any) => ({ session: f.session_name, term: f.term_name, categoryId: f.category_id, category: f.category_name, amount: Number(f.amount) })),
    adjustments: data.adjustments.map((a: any) => ({
      id: a.id,
      studentId: data.id,
      type: adjustmentLabels[a.adjustment_type] ?? 'Other',
      amount: Number(a.amount),
      reason: a.reason,
      appliedTo: a.category_name ?? TOTAL_FEES,
      session: a.session_name,
      term: a.term_name,
    })),
    termBursaries: data.term_bursaries.map((b: any) => ({
      session: b.session_name,
      term: b.term_name,
      name: b.name,
      mode: b.discount_mode,
      value: Number(b.discount_value),
      appliesTo: b.applies_to,
      itemIds: b.applicable_fee_items,
    })),
    bursary: toBursaryTag(data.bursary),
    group: data.group,
    payments,
    sessions,
    current,
    form: {
      firstName: data.first_name,
      lastName: data.last_name,
      middleName: data.middle_name ?? '',
      admission: data.admission_number,
      gender: data.gender ?? '',
      dateOfBirth: data.date_of_birth ?? '',
      dateOfAdmission: data.date_of_admission ?? '',
      status: data.status,
      classId: currentEnrollment?.class_id ?? '',
      admissionType: currentEnrollment?.admission_type ?? 'new',
      guardian: {
        id: primary?.id ?? '',
        fullName: primary?.full_name ?? '',
        phone: primary?.phone ?? '',
        email: primary?.email ?? '',
        address: primary?.address ?? '',
        relationship: primary?.relationship ?? 'guardian',
      },
    },
  }
})

/** Existing guardians matching a name or phone number, with their children to tell them apart. */
export async function searchGuardians(schoolId: string, text: string): Promise<GuardianMatch[]> {
  const words = text.slice(0, 100).replace(/[*%_\\"(),]/g, ' ').trim().split(/\s+/).filter(Boolean)
  if (!words.length) return []
  const pattern = `*${words.join('*')}*`

  const admin = createAdminClient()
  const { data: guardians, error } = await admin
    .from('guardians')
    .select('id, full_name, phone, email, address')
    .eq('school_id', schoolId)
    .or(`full_name.ilike."${pattern}",phone.ilike."${pattern}"`)
    .order('full_name')
    .limit(8)
  if (error) throw new Error(`guardians failed: ${error.message}`)
  if (!guardians.length) return []

  const { data: links, error: linkError } = await admin.from('student_guardians').select('guardian_id, student_id, relationship').in('guardian_id', guardians.map(g => g.id))
  if (linkError) throw new Error(`student_guardians failed: ${linkError.message}`)
  const { data: students, error: studentError } = links.length
    ? await admin.from('students').select('id, first_name, last_name').in('id', links.map(l => l.student_id))
    : { data: [], error: null }
  if (studentError) throw new Error(`students failed: ${studentError.message}`)

  return guardians.map(g => {
    const own = links.filter(l => l.guardian_id === g.id)
    return {
      id: g.id,
      fullName: g.full_name,
      phone: g.phone,
      email: g.email ?? '',
      address: g.address ?? '',
      relationship: own[0]?.relationship ?? 'guardian',
      children: own.flatMap(l => {
        const child = students?.find(s => s.id === l.student_id)
        return child ? [`${child.first_name} ${child.last_name}`] : []
      }),
    }
  })
}
