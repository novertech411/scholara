import { cn } from '@/lib/utils'
import { initials } from '@/lib/format'

type AvatarProps = { name?: string; label?: string; size?: 'default' | 'small'; className?: string }

/** Initials avatar. Pass `name` to derive initials, or `label` to show text as-is. */
export function Avatar({ name, label, size = 'default', className }: AvatarProps) {
  return <div className={cn('avatar', size === 'small' && 'small', className)}>{label ?? (name ? initials(name) : '')}</div>
}
