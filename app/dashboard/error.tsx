'use client'

import { Card } from '@/components/shared/card'

export default function DashboardError({ reset }: { reset: () => void }) {
  return (
    <Card title="This page could not be loaded">
      <p className="field-hint">Please try again. If this continues, ask your administrator to check the database setup.</p>
      <button className="primary-button" onClick={reset}>Try again</button>
    </Card>
  )
}
