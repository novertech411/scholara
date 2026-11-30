import type { StaffRole } from '@/lib/supabase/database.types'

/*
 * Who can do what. Client code uses this to hide controls;
 * Server Actions use it to refuse the request, which is the check that counts.
 */
export type GroupPermission = 'viewGroups' | 'createGroups' | 'editGroups' | 'deleteGroups' | 'manageMembers' | 'makePayments'

/**
 * Outside groups: recording money, student records, discounts, and the fee setup itself.
 * `manageBursaryTypes` creates, edits and deletes bursary types; `assignBursaries` gives
 * and removes a student's bursary. A group's bursary is a group setting (`editGroups`).
 */
export type SchoolPermission = 'recordPayments' | 'manageStudents' | 'addAdjustments' | 'manageFeeStructure' | 'manageBursaryTypes' | 'assignBursaries'

export type Permission = GroupPermission | SchoolPermission

const permissions: Record<StaffRole, Permission[]> = {
  administrator: ['viewGroups', 'createGroups', 'editGroups', 'deleteGroups', 'manageMembers', 'makePayments', 'recordPayments', 'manageStudents', 'addAdjustments', 'manageFeeStructure', 'manageBursaryTypes', 'assignBursaries'],
  accountant: ['viewGroups', 'createGroups', 'manageMembers', 'makePayments', 'recordPayments', 'manageStudents', 'addAdjustments', 'assignBursaries'],
  proprietor: ['viewGroups'],
}

export const can = (role: StaffRole, permission: Permission) => permissions[role].includes(permission)

/** For hiding controls on a page. Demo mode has no staff member, and shows everything. */
export const staffCan = (staff: { role: StaffRole } | null, permission: Permission) => !staff || can(staff.role, permission)

/** The database stores `administrator`; staff see it as Super Admin. */
export const roleLabels: Record<StaffRole, string> = {
  administrator: 'Super Admin',
  accountant: 'School Accountant',
  proprietor: 'Proprietor',
}
