import { Avatar } from '@/components/shared/avatar'

/** Avatar + name + secondary line, used in table rows. */
export function PersonCell({ name, detail, bold = false }: { name: string; detail: string; bold?: boolean }) {
  return (
    <div className="student-cell">
      <Avatar name={name} size="small" />
      <span>
        {bold ? <strong>{name}</strong> : name}
        <small>{detail}</small>
      </span>
    </div>
  )
}
