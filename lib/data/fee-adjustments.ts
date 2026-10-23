import type { FeeAdjustment } from '@/lib/types'

export const feeAdjustments: FeeAdjustment[] = [
  {
    id: 'adj-001',
    studentId: '1',
    type: 'Sibling Discount',
    amount: 10000,
    reason: 'Younger sibling enrolled in Primary 3',
    appliedTo: 'Development Levy',
    session: '2026/2027',
    term: 'First Term',
  },
]
