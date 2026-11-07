'use client'

import { Loader2 } from 'lucide-react'
import { Modal } from '@/components/shared/modal'

type ConfirmDialogProps = {
  title: string
  description?: React.ReactNode
  confirmLabel: string
  pendingLabel?: string
  danger?: boolean
  pending?: boolean
  error?: string
  onConfirm: () => void
  onClose: () => void
  children?: React.ReactNode
}

/** A plain "are you sure?" step in the app's own modal. */
export function ConfirmDialog({ title, description, confirmLabel, pendingLabel = 'Saving…', danger, pending, error, onConfirm, onClose, children }: ConfirmDialogProps) {
  return (
    <Modal
      title={title}
      description={description}
      onClose={pending ? () => {} : onClose}
      footer={
        <>
          <button type="button" className="secondary-button" onClick={onClose} disabled={pending}>Cancel</button>
          <button type="button" className={danger ? 'danger-button' : 'primary-button'} onClick={onConfirm} disabled={pending}>
            {pending ? <><Loader2 className="spin" /> {pendingLabel}</> : confirmLabel}
          </button>
        </>
      }
    >
      {children}
      {error && <p className="form-error" role="alert">{error}</p>}
    </Modal>
  )
}
