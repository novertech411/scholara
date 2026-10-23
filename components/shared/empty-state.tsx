import { CircleDollarSign } from 'lucide-react'

type EmptyStateProps = { title: string; description: string; icon?: React.ReactNode }

export function EmptyState({ title, description, icon = <CircleDollarSign /> }: EmptyStateProps) {
  return (
    <div className="empty-workspace">
      {icon}
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  )
}
