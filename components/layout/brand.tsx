import Image from 'next/image'
import { school } from '@/lib/data/school'

export function Brand({ className }: { className?: string }) {
  return (
    <div className={`brand ${className ?? ''}`}>
      <span className="brand-icon">
        <Image
          src="/logo.png"
          alt={`${school.name} Logo`}
          width={38}
          height={38}
          className="brand-logo-img"
          priority
        />
      </span>
      <span>
        {school.name}
        <br />
        <small>{school.tagline}</small>
      </span>
    </div>
  )
}

