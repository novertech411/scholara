import { Edit3, Plus } from 'lucide-react'

type FeePanelProps = { title: string; description: string; action?: string; onAction?: () => void; children: React.ReactNode }

export function FeePanel({ title, description, action, onAction, children }: FeePanelProps) {
  return (
    <section className="fee-panel">
      <div className="panel-head">
        <div>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
        {action && (
          <button className="primary-action" onClick={onAction}>
            <Plus /> {action}
          </button>
        )}
      </div>
      {children}
    </section>
  )
}

export function EditAction({ onClick }: { onClick?: () => void }) {
  return (
    <button className="text-action" onClick={onClick}>
      <Edit3 /> Edit
    </button>
  )
}
