import { Building2 } from 'lucide-react'
import { school } from '@/lib/data/school'

export function Brand() {
  return (
    <div className="brand">
      <span className="brand-icon">
        <Building2 />
      </span>
      <span>
        {school.name}
        <br />
        <small>{school.tagline}</small>
      </span>
    </div>
  )
}
