import type { StaffRole } from '@/lib/supabase/database.types'

/*
 * Who can do what with payment groups. Client code uses this to hide controls;
 * Server Actions use it to refuse the request, which is the check that counts.
 */
export type GroupPermission = 'viewGroups' | 'createGroups' | 'editGroups' | 'deleteGroups' | 'manageMembers' | 'makePayments'

const groupPermissions: Record<StaffRole, GroupPermission[]> = {
  administrator: ['viewGroups', 'createGroups', 'editGroups', 'deleteGroups', 'manageMembers', 'makePayments'],
  accountant: ['viewGroups', 'createGroups', 'manageMembers', 'makePayments'],
  proprietor: ['viewGroups'],
}

export const can = (role: StaffRole, permission: GroupPermission) => groupPermissions[role].includes(permission)

/** The database stores `administrator`; staff see it as Super Admin. */
export const roleLabels: Record<StaffRole, string> = {
  administrator: 'Super Admin',
  accountant: 'School Accountant',
  proprietor: 'Proprietor',
}
