'use client'

import { useEffect } from 'react'
import { X } from 'lucide-react'

type ModalProps = {
  title: React.ReactNode
  eyebrow?: React.ReactNode
  description?: React.ReactNode
  footer?: React.ReactNode
  onClose: () => void
  /** `default` is the compact modal, `wide` the larger configuration modal. */
  variant?: 'default' | 'wide'
  children?: React.ReactNode
}

const classes = {
  default: { backdrop: 'modal-backdrop', modal: 'modal', header: 'modal-header', close: 'close-button', eyebrow: 'eyebrow', footer: 'modal-footer' },
  wide: { backdrop: 'fee-modal-backdrop', modal: 'fee-modal', header: undefined, close: 'close-modal', eyebrow: 'fee-kicker', footer: undefined },
}

export function Modal({ title, eyebrow, description, footer, onClose, variant = 'default', children }: ModalProps) {
  const c = classes[variant]

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className={c.backdrop} onClick={event => event.target === event.currentTarget && onClose()}>
      <section className={c.modal} role="dialog" aria-modal="true">
        <header className={c.header}>
          <div>
            {eyebrow && <span className={c.eyebrow}>{eyebrow}</span>}
            <h2>{title}</h2>
            {description && <p>{description}</p>}
          </div>
          <button className={c.close} onClick={onClose} aria-label="Close">
            <X />
          </button>
        </header>
        {children}
        {footer && <footer className={c.footer}>{footer}</footer>}
      </section>
    </div>
  )
}
