import { cn } from '@/lib/utils'

type CardProps = {
  title?: React.ReactNode
  description?: React.ReactNode
  action?: React.ReactNode
  className?: string
  children?: React.ReactNode
}

/** White content card with an optional title row. */
export function Card({ title, description, action, className, children }: CardProps) {
  return (
    <section className={cn('card', className)}>
      {(title || action) && (
        <div className="card-heading">
          <div>
            {title && <h3>{title}</h3>}
            {description && <p>{description}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}
