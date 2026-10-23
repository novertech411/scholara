export type StatTone = 'lavender' | 'blue' | 'mint' | 'peach'

type StatCardProps = { icon: React.ReactNode; label: string; value: string; note: string; tone: StatTone; className?: string }

export function StatCard({ icon, label, value, note, tone, className }: StatCardProps) {
  return (
    <article className={`stat ${tone}${className ? ` ${className}` : ''}`}>
      <div className="stat-label">
        <span>{icon}</span>
        {label}
      </div>
      <strong>{value}</strong>
      <p>{note}</p>
    </article>
  )
}
