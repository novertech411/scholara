import { cn } from '@/lib/utils'

export type BadgeTone = 'active' | 'inactive' | 'current' | 'upcoming' | 'danger'

/** Pill badge: active/current = green, upcoming = blue, inactive = grey, danger = red. */
export function StatusBadge({ tone, children }: { tone: BadgeTone; children: React.ReactNode }) {
  return <span className={cn('badge', `${tone}-badge`)}>{children}</span>
}
