import { StatusBadge, type BadgeTone } from '@/components/shared/status-badge'
import type { EnrollmentStatus } from '@/lib/types'

const tones: Record<EnrollmentStatus, BadgeTone> = {
  Active: 'active',
  Completed: 'upcoming',
  Withdrawn: 'danger',
  Transferred: 'inactive',
}

/** Active = green, Completed = blue, Withdrawn = red, Transferred = grey. */
export function EnrollmentBadge({ status }: { status: EnrollmentStatus }) {
  return <StatusBadge tone={tones[status]}>{status}</StatusBadge>
}
