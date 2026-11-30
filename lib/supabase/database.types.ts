import {
  TOTAL_FEES,
  type AcademicSession,
  type AdjustmentType,
  type Enrollment,
  type EnrollmentStatus,
  type FeeAdjustment,
  type FeeCategory,
  type Guardian,
  type Payment,
  type PaymentStatus,
  type Student,
  type StudentRecord,
} from '@/lib/types'

/** Stored text checks. Display strings stay in `lib/types.ts`. */
export type StaffRole = 'administrator' | 'accountant' | 'proprietor'
export type SessionStatus = 'upcoming' | 'current' | 'completed'
export type TermName = 'First Term' | 'Second Term' | 'Third Term'
export type ClassLevel = 'primary' | 'junior_secondary' | 'senior_secondary'
export type StudentStatus = 'active' | 'graduated' | 'withdrawn' | 'transferred'
export type GuardianRelationship = 'father' | 'mother' | 'guardian' | 'uncle' | 'aunt' | 'sibling' | 'other'
export type EnrollmentStatusDb = 'active' | 'completed' | 'withdrawn' | 'transferred'
export type AdmissionType = 'new' | 'transfer' | 'promoted' | 'repeated'
export type AdjustmentTypeDb = 'scholarship' | 'sibling_discount' | 'bursary' | 'other'
export type PaymentMethodDb = 'bank_transfer' | 'bank_deposit'
export type BursaryModeDb = 'percentage' | 'fixed'
export type BursaryAppliesToDb = 'all_fees' | 'specific_items'
export type BursarySourceDb = 'individual' | 'group'

type Table<Row, Insert, Update> = {
  Row: Row
  Insert: Insert
  Update: Update
  Relationships: []
}

export type Database = {
  public: {
    Tables: {
      schools: Table<
        {
          id: string
          name: string
          address: string | null
          phone: string | null
          email: string | null
          motto: string | null
          logo_url: string | null
          receipt_prefix: string
          created_at: string
          updated_at: string
        },
        {
          id?: string
          name: string
          address?: string | null
          phone?: string | null
          email?: string | null
          motto?: string | null
          logo_url?: string | null
          receipt_prefix?: string
          created_at?: string
          updated_at?: string
        },
        {
          id?: string
          name?: string
          address?: string | null
          phone?: string | null
          email?: string | null
          motto?: string | null
          logo_url?: string | null
          receipt_prefix?: string
          created_at?: string
          updated_at?: string
        }
      >
      staff: Table<
        {
          id: string
          auth_user_id: string | null
          school_id: string
          first_name: string
          last_name: string
          email: string
          phone: string | null
          role: StaffRole
          is_active: boolean
          created_at: string
          updated_at: string
        },
        {
          id?: string
          auth_user_id?: string | null
          school_id: string
          first_name: string
          last_name: string
          email: string
          phone?: string | null
          role: StaffRole
          is_active?: boolean
          created_at?: string
          updated_at?: string
        },
        {
          id?: string
          auth_user_id?: string | null
          school_id?: string
          first_name?: string
          last_name?: string
          email?: string
          phone?: string | null
          role?: StaffRole
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
      >
      academic_sessions: Table<
        {
          id: string
          school_id: string
          name: string
          start_date: string
          end_date: string
          is_current: boolean
          status: SessionStatus
          created_at: string
          updated_at: string
        },
        {
          id?: string
          school_id: string
          name: string
          start_date: string
          end_date: string
          is_current?: boolean
          status?: SessionStatus
          created_at?: string
          updated_at?: string
        },
        {
          id?: string
          school_id?: string
          name?: string
          start_date?: string
          end_date?: string
          is_current?: boolean
          status?: SessionStatus
          created_at?: string
          updated_at?: string
        }
      >
      terms: Table<
        {
          id: string
          session_id: string
          name: TermName
          start_date: string
          end_date: string
          is_current: boolean
          created_at: string
        },
        {
          id?: string
          session_id: string
          name: TermName
          start_date: string
          end_date: string
          is_current?: boolean
          created_at?: string
        },
        {
          id?: string
          session_id?: string
          name?: TermName
          start_date?: string
          end_date?: string
          is_current?: boolean
          created_at?: string
        }
      >
      classes: Table<
        {
          id: string
          school_id: string
          name: string
          short_code: string
          level: ClassLevel
          sort_order: number
          is_active: boolean
          created_at: string
        },
        {
          id?: string
          school_id: string
          name: string
          short_code: string
          level: ClassLevel
          sort_order?: number
          is_active?: boolean
          created_at?: string
        },
        {
          id?: string
          school_id?: string
          name?: string
          short_code?: string
          level?: ClassLevel
          sort_order?: number
          is_active?: boolean
          created_at?: string
        }
      >
      guardians: Table<
        {
          id: string
          school_id: string
          full_name: string
          phone: string
          email: string | null
          address: string | null
          created_at: string
          updated_at: string
        },
        {
          id?: string
          school_id: string
          full_name: string
          phone: string
          email?: string | null
          address?: string | null
          created_at?: string
          updated_at?: string
        },
        {
          id?: string
          school_id?: string
          full_name?: string
          phone?: string
          email?: string | null
          address?: string | null
          created_at?: string
          updated_at?: string
        }
      >
      students: Table<
        {
          id: string
          school_id: string
          admission_number: string
          first_name: string
          last_name: string
          middle_name: string | null
          gender: 'male' | 'female' | null
          date_of_birth: string | null
          date_of_admission: string
          status: StudentStatus
          created_at: string
          updated_at: string
        },
        {
          id?: string
          school_id: string
          admission_number: string
          first_name: string
          last_name: string
          middle_name?: string | null
          gender?: 'male' | 'female' | null
          date_of_birth?: string | null
          date_of_admission?: string
          status?: StudentStatus
          created_at?: string
          updated_at?: string
        },
        {
          id?: string
          school_id?: string
          admission_number?: string
          first_name?: string
          last_name?: string
          middle_name?: string | null
          gender?: 'male' | 'female' | null
          date_of_birth?: string | null
          date_of_admission?: string
          status?: StudentStatus
          created_at?: string
          updated_at?: string
        }
      >
      student_guardians: Table<
        {
          id: string
          student_id: string
          guardian_id: string
          relationship: GuardianRelationship
          is_primary: boolean
        },
        {
          id?: string
          student_id: string
          guardian_id: string
          relationship: GuardianRelationship
          is_primary?: boolean
        },
        {
          id?: string
          student_id?: string
          guardian_id?: string
          relationship?: GuardianRelationship
          is_primary?: boolean
        }
      >
      enrollments: Table<
        {
          id: string
          student_id: string
          class_id: string
          session_id: string
          enrollment_date: string
          admission_type: AdmissionType
          status: EnrollmentStatusDb
          created_at: string
        },
        {
          id?: string
          student_id: string
          class_id: string
          session_id: string
          enrollment_date?: string
          admission_type?: AdmissionType
          status?: EnrollmentStatusDb
          created_at?: string
        },
        {
          id?: string
          student_id?: string
          class_id?: string
          session_id?: string
          enrollment_date?: string
          admission_type?: AdmissionType
          status?: EnrollmentStatusDb
          created_at?: string
        }
      >
      fee_categories: Table<
        {
          id: string
          school_id: string
          name: string
          description: string | null
          is_active: boolean
          created_at: string
        },
        {
          id?: string
          school_id: string
          name: string
          description?: string | null
          is_active?: boolean
          created_at?: string
        },
        {
          id?: string
          school_id?: string
          name?: string
          description?: string | null
          is_active?: boolean
          created_at?: string
        }
      >
      fee_assignments: Table<
        {
          id: string
          class_id: string
          fee_category_id: string
          session_id: string
          term_id: string
          amount: number
          is_required: boolean
          created_at: string
          updated_at: string
        },
        {
          id?: string
          class_id: string
          fee_category_id: string
          session_id: string
          term_id: string
          amount: number
          is_required?: boolean
          created_at?: string
          updated_at?: string
        },
        {
          id?: string
          class_id?: string
          fee_category_id?: string
          session_id?: string
          term_id?: string
          amount?: number
          is_required?: boolean
          created_at?: string
          updated_at?: string
        }
      >
      fee_adjustments: Table<
        {
          id: string
          student_id: string
          fee_category_id: string | null
          session_id: string
          term_id: string
          adjustment_type: AdjustmentTypeDb
          amount: number
          reason: string
          created_by: string | null
          created_at: string
          request_id: string | null
        },
        {
          id?: string
          student_id: string
          fee_category_id?: string | null
          session_id: string
          term_id: string
          adjustment_type: AdjustmentTypeDb
          amount: number
          reason: string
          created_by?: string | null
          created_at?: string
          request_id?: string | null
        },
        {
          id?: string
          student_id?: string
          fee_category_id?: string | null
          session_id?: string
          term_id?: string
          adjustment_type?: AdjustmentTypeDb
          amount?: number
          reason?: string
          created_by?: string | null
          created_at?: string
        }
      >
      payments: Table<
        {
          id: string
          school_id: string
          student_id: string
          session_id: string
          term_id: string
          receipt_number: string
          amount: number
          payment_method: PaymentMethodDb
          payment_date: string
          transaction_reference: string | null
          notes: string | null
          recorded_by: string
          created_at: string
          request_id: string | null
          original_fees: number | null
          bursary_name: string | null
          bursary_discount: number | null
          discounted_fees: number | null
        },
        {
          id?: string
          school_id: string
          student_id: string
          session_id: string
          term_id: string
          receipt_number: string
          amount: number
          payment_method: PaymentMethodDb
          payment_date: string
          transaction_reference?: string | null
          notes?: string | null
          recorded_by: string
          created_at?: string
          request_id?: string | null
          original_fees?: number | null
          bursary_name?: string | null
          bursary_discount?: number | null
          discounted_fees?: number | null
        },
        {
          id?: string
          school_id?: string
          student_id?: string
          session_id?: string
          term_id?: string
          receipt_number?: string
          amount?: number
          payment_method?: PaymentMethodDb
          payment_date?: string
          transaction_reference?: string | null
          notes?: string | null
          recorded_by?: string
          created_at?: string
        }
      >
      payment_groups: Table<
        {
          id: string
          school_id: string
          name: string
          description: string | null
          created_by: string | null
          created_at: string
          updated_at: string
        },
        {
          id?: string
          school_id: string
          name: string
          description?: string | null
          created_by?: string | null
          created_at?: string
          updated_at?: string
        },
        {
          name?: string
          description?: string | null
          updated_at?: string
        }
      >
      payment_group_members: Table<
        {
          id: string
          group_id: string
          student_id: string
          added_at: string
          added_by: string | null
        },
        {
          id?: string
          group_id: string
          student_id: string
          added_at?: string
          added_by?: string | null
        },
        {
          group_id?: string
        }
      >
      group_payments: Table<
        {
          id: string
          school_id: string
          group_id: string | null
          group_name: string
          session_id: string
          term_id: string
          reference_number: string
          total_amount: number
          payment_method: PaymentMethodDb
          payment_date: string
          transaction_reference: string | null
          notes: string | null
          recorded_by: string
          request_id: string
          created_at: string
        },
        never,
        never
      >
      group_payment_allocations: Table<
        {
          id: string
          group_payment_id: string
          payment_id: string
          student_id: string
          student_name: string
          class_name: string | null
          amount: number
          balance_before: number
          balance_after: number
        },
        never,
        never
      >
      bursary_types: Table<
        {
          id: string
          school_id: string
          name: string
          discount_mode: BursaryModeDb
          discount_value: number
          applies_to: BursaryAppliesToDb
          applicable_fee_items: string[] | null
          color: string
          created_by: string | null
          created_at: string
          updated_at: string
        },
        never,
        never
      >
      student_bursaries: Table<
        {
          id: string
          student_id: string
          bursary_type_id: string
          assigned_by: string | null
          source: BursarySourceDb
          assigned_at: string
        },
        never,
        never
      >
      payment_group_bursary: Table<
        {
          id: string
          group_id: string
          bursary_type_id: string
          assigned_by: string | null
          assigned_at: string
        },
        never,
        never
      >
      term_bursaries: Table<
        {
          id: string
          student_id: string
          session_id: string
          term_id: string
          bursary_type_id: string | null
          name: string
          discount_mode: BursaryModeDb
          discount_value: number
          applies_to: BursaryAppliesToDb
          applicable_fee_items: string[] | null
          updated_at: string
        },
        never,
        never
      >
    }
    Views: { [_ in never]: never }
    Functions: {
      generate_receipt_number: {
        Args: { p_school_id: string }
        Returns: string
      }
    }
    Enums: { [_ in never]: never }
    CompositeTypes: { [_ in never]: never }
  }
}

export type Tables<Name extends keyof Database['public']['Tables']> = Database['public']['Tables'][Name]['Row']

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const sessionStatusToDomain: Record<SessionStatus, AcademicSession['status']> = {
  completed: 'Completed',
  current: 'Current',
  upcoming: 'Upcoming',
}

const enrollmentStatusToDomain: Record<EnrollmentStatusDb, EnrollmentStatus> = {
  active: 'Active',
  completed: 'Completed',
  withdrawn: 'Withdrawn',
  transferred: 'Transferred',
}

const adjustmentTypeToDomain: Record<AdjustmentTypeDb, AdjustmentType> = {
  scholarship: 'Scholarship',
  sibling_discount: 'Sibling Discount',
  bursary: 'Bursary',
  other: 'Other',
}

const paymentMethodToDomain: Record<PaymentMethodDb, string> = {
  bank_transfer: 'Bank Transfer',
  bank_deposit: 'Bank Deposit',
}

/** `01 Sep 2025 — 31 Jul 2026`, matching `sessionHistory` in `lib/data/fee-structure.ts`. */
function formatPeriod(start: string, end: string) {
  const format = (iso: string) => {
    const [year, month, day] = iso.slice(0, 10).split('-')
    return `${day} ${MONTHS[Number(month) - 1]} ${year}`
  }
  return `${format(start)} — ${format(end)}`
}

/** Father, Mother, or Guardian. Wider database relationships fold into Guardian. */
export function toGuardianRelationship(relationship: GuardianRelationship): Guardian['relationship'] {
  if (relationship === 'father') return 'Father'
  if (relationship === 'mother') return 'Mother'
  return 'Guardian'
}

export function toClassLevel(level: ClassLevel) {
  if (level === 'primary') return 'Primary'
  if (level === 'junior_secondary') return 'Junior Secondary'
  return 'Senior Secondary'
}

/** `graduated` is a student record status. The profile uses the enrollment status instead. */
export function toEnrollmentStatus(status: EnrollmentStatusDb | StudentStatus): EnrollmentStatus {
  if (status === 'graduated') return 'Completed'
  return enrollmentStatusToDomain[status]
}

export function toAcademicSession(row: Tables<'academic_sessions'>): AcademicSession {
  return {
    name: row.name,
    period: formatPeriod(row.start_date, row.end_date),
    status: sessionStatusToDomain[row.status],
  }
}

/** Domain `FeeCategory.id` is a mock number. Callers keep the database id separately. */
export function toFeeCategory(row: Tables<'fee_categories'>): Omit<FeeCategory, 'id'> {
  return {
    name: row.name,
    description: row.description ?? '',
    active: row.is_active,
  }
}

export function toStudentRecord(input: {
  id: string
  firstName: string
  lastName: string
  middleName?: string | null
  admissionNumber: string
  className: string
  enrollmentStatus: EnrollmentStatusDb
  guardian: {
    fullName: string
    relationship: GuardianRelationship
    phone: string
    email?: string | null
    address?: string | null
  }
}): StudentRecord {
  return {
    id: input.id,
    name: [input.firstName, input.middleName, input.lastName].filter(Boolean).join(' '),
    admission: input.admissionNumber,
    className: input.className,
    enrollmentStatus: enrollmentStatusToDomain[input.enrollmentStatus],
    guardian: {
      name: input.guardian.fullName,
      relationship: toGuardianRelationship(input.guardian.relationship),
      phone: input.guardian.phone,
      email: input.guardian.email ?? undefined,
      address: input.guardian.address ?? undefined,
    },
  }
}

/** Same rule as `getPaymentStatus` in `lib/student-finance.ts`. */
export function toStudent(student: StudentRecord, fees: number, paid: number): Student {
  const status: PaymentStatus = paid >= fees && fees > 0 ? 'Fully Paid' : paid > 0 ? 'Partially Paid' : 'Unpaid'
  return { ...student, fees, paid, status }
}

export function toEnrollment(input: {
  studentId: string
  sessionName: string
  className: string
  status: EnrollmentStatusDb
}): Enrollment {
  return {
    studentId: input.studentId,
    session: input.sessionName,
    className: input.className,
    status: enrollmentStatusToDomain[input.status],
  }
}

/**
 * A null `appliedTo` is a whole-bill discount (`TOTAL_FEES`).
 * Amounts may arrive as strings because Postgres `numeric` is not a JSON number.
 */
export function toFeeAdjustment(input: {
  id: string
  studentId: string
  type: AdjustmentTypeDb
  amount: number | string
  reason: string
  appliedTo: string | null
  sessionName: string
  termName: string
}): FeeAdjustment {
  return {
    id: input.id,
    studentId: input.studentId,
    type: adjustmentTypeToDomain[input.type],
    amount: Number(input.amount),
    reason: input.reason,
    appliedTo: input.appliedTo ?? TOTAL_FEES,
    session: input.sessionName,
    term: input.termName,
  }
}

/**
 * `Payment.id` in the app is the receipt number (`NPS-2026-0084`), which is
 * `receipt_number` here. The database primary key stays on the row.
 */
export function toPayment(input: {
  studentId: string
  studentName: string
  admissionNumber: string
  className: string
  amount: number | string
  paymentMethod: PaymentMethodDb
  paymentDate: string
  transactionReference?: string | null
  recordedByName: string
  sessionName: string
  termName: string
  receiptNumber: string
}): Payment {
  return {
    id: input.receiptNumber,
    receipt: input.receiptNumber,
    studentId: input.studentId,
    student: input.studentName,
    admission: input.admissionNumber,
    className: input.className,
    amount: Number(input.amount),
    method: paymentMethodToDomain[input.paymentMethod],
    date: input.paymentDate,
    reference: input.transactionReference ?? '',
    recordedBy: input.recordedByName,
    session: input.sessionName,
    term: input.termName,
  }
}
