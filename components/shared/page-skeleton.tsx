/** Shown instantly while a page's data loads. `stats` adds the row of figure cards. */
export function PageSkeleton({ stats = 0, rows = 6 }: { stats?: number; rows?: number }) {
  return (
    <div className="page-skeleton" role="status" aria-label="Loading">
      <div className="skeleton-line skeleton-title" />
      <div className="skeleton-line skeleton-subtitle" />
      {stats > 0 && (
        <div className="skeleton-stats">
          {Array.from({ length: stats }, (_, i) => <div className="skeleton-block" key={i} />)}
        </div>
      )}
      <div className="skeleton-table">
        {Array.from({ length: rows }, (_, i) => <div className="skeleton-line" key={i} />)}
      </div>
    </div>
  )
}
