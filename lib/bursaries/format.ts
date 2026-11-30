import { naira } from '@/lib/format'
import type { BursaryMode, BursaryTag } from '@/lib/types'

/** 50% → "50%", ₦15,000 → "₦15,000 off". */
export const bursaryDiscountText = (mode: BursaryMode, value: number) => (mode === 'percentage' ? `${value.toLocaleString('en-NG')}%` : `${naira(value)} off`)

/** "Staff Child – 50%" or "Scholarship – ₦15,000 off", for tags. */
export const bursaryTagText = (bursary: Pick<BursaryTag, 'name' | 'mode' | 'value'>) => `${bursary.name} – ${bursaryDiscountText(bursary.mode, bursary.value)}`

/** "Staff Child: -50%" or "Scholarship: -₦15,000", for payment screens. */
export const bursaryMinusText = (bursary: Pick<BursaryTag, 'name' | 'mode' | 'value'>) =>
  `${bursary.name}: -${bursary.mode === 'percentage' ? `${bursary.value.toLocaleString('en-NG')}%` : naira(bursary.value)}`

/** "50% off all fees" or "₦15,000 off Tuition Fee and ICT Fee". */
export function bursarySummary(bursary: { mode: BursaryMode; value: number; appliesTo: string; itemNames: string[] }) {
  const amount = bursary.mode === 'percentage' ? `${bursary.value.toLocaleString('en-NG')}%` : naira(bursary.value)
  const names = bursary.itemNames
  const items = bursary.appliesTo === 'all_fees' ? 'all fees' : names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : (names[0] ?? 'chosen fees')
  return `${amount} off ${items}`
}

/** Tag colours offered first. Any hex colour can still be picked. */
export const bursaryColorPresets = ['#16a34a', '#2563eb', '#9333ea', '#db2777', '#ea580c', '#ca8a04', '#0d9488', '#475569']
