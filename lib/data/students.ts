import type { Student } from '@/lib/types'

/**
 * Mock students. `fees` and `paid` are this term's figures (2026/2027 First Term):
 * fees = class fees minus adjustments and bursaries (bursaries.ts), paid = sum of this
 * term's payments in payments.ts.
 */
export const students: Student[] = [
  {
    id: '1', name: 'Amara Okafor', admission: 'NPS/24/001', className: 'JSS 2', enrollmentStatus: 'Active',
    fees: 75000, paid: 65000, status: 'Partially Paid',
    guardian: { name: 'Chinedu Okafor', relationship: 'Father', phone: '+234 803 412 7781', email: 'chinedu.okafor@example.com', address: '14 Admiralty Way, Lekki Phase 1, Lagos' },
  },
  {
    id: '2', name: 'Yusuf Bello', admission: 'NPS/24/014', className: 'Primary 5', enrollmentStatus: 'Active',
    fees: 68000, paid: 60000, status: 'Partially Paid',
    guardian: { name: 'Aisha Bello', relationship: 'Mother', phone: '+234 806 220 1945', email: 'aisha.bello@example.com' },
  },
  {
    id: '3', name: 'Chiamaka Eze', admission: 'NPS/24/027', className: 'JSS 1', enrollmentStatus: 'Active',
    fees: 60000, paid: 0, status: 'Unpaid',
    guardian: { name: 'Ifeanyi Eze', relationship: 'Father', phone: '+234 802 778 3310', address: '7 Ogui Road, Enugu' },
  },
  {
    id: '4', name: 'Daniel Adeyemi', admission: 'NPS/24/031', className: 'Primary 3', enrollmentStatus: 'Active',
    fees: 61000, paid: 61000, status: 'Fully Paid',
    guardian: { name: 'Tolu Adeyemi', relationship: 'Mother', phone: '+234 809 145 6672', email: 'tolu.adeyemi@example.com', address: '22 Bode Thomas Street, Surulere, Lagos' },
  },
  {
    id: '5', name: 'Zainab Musa', admission: 'NPS/24/044', className: 'JSS 3', enrollmentStatus: 'Active',
    fees: 91000, paid: 75000, status: 'Partially Paid',
    guardian: { name: 'Sani Musa', relationship: 'Father', phone: '+234 805 903 4418' },
  },
  {
    id: '6', name: 'Emeka Nwosu', admission: 'NPS/24/052', className: 'Primary 6', enrollmentStatus: 'Active',
    fees: 69000, paid: 45000, status: 'Partially Paid',
    guardian: { name: 'Ngozi Nwosu', relationship: 'Guardian', phone: '+234 807 361 2289', email: 'ngozi.nwosu@example.com' },
  },
]

export const findStudent = (id: string) => students.find(s => s.id === id)

export const totalCollected = students.reduce((sum, s) => sum + s.paid, 0)
export const totalOutstanding = students.reduce((sum, s) => sum + s.fees - s.paid, 0)
export const studentsWithBalance = students.filter(s => s.paid < s.fees)

export const filterStudents = (list: Student[], query: string) => {
  const q = query.trim().toLowerCase()
  return q ? list.filter(s => `${s.name} ${s.admission} ${s.className}`.toLowerCase().includes(q)) : list
}
