export type Column<T> = {
  key: string
  header: React.ReactNode
  cell: (row: T) => React.ReactNode
}

type DataTableProps<T> = {
  columns: Column<T>[]
  rows: T[]
  getRowKey: (row: T, index: number) => React.Key
  /** `default` is the light dashboard table, `bordered` the configuration-style table. */
  variant?: 'default' | 'bordered'
  className?: string
  /** Extra class for individual rows, e.g. to highlight them. */
  getRowClassName?: (row: T) => string | undefined
  /** Cells for a summary row (one per column) rendered in <tfoot>. */
  footer?: React.ReactNode[]
}

/** Text for the row label when a table stacks into cards on phones (see app/responsive.css). */
const labelFor = (header: React.ReactNode) => (typeof header === 'string' ? header : undefined)

export function DataTable<T>({ columns, rows, getRowKey, variant = 'default', className, getRowClassName, footer }: DataTableProps<T>) {
  const wrapClass = variant === 'bordered' ? 'fee-table-wrap' : 'data-table-wrap'
  return (
    <div className={className ? `${wrapClass} ${className}` : wrapClass}>
      <table>
        <thead>
          <tr>
            {columns.map(column => (
              <th key={column.key}>{column.header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={getRowKey(row, index)} className={getRowClassName?.(row)}>
              {columns.map(column => (
                <td key={column.key} data-label={labelFor(column.header)}>{column.cell(row)}</td>
              ))}
            </tr>
          ))}
        </tbody>
        {footer && (
          <tfoot>
            <tr>
              {footer.map((cell, i) => (
                <td key={columns[i]?.key ?? i} data-label={labelFor(columns[i]?.header)}>{cell}</td>
              ))}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  )
}
