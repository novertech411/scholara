'use client'

import { useState } from 'react'
import { Plus } from 'lucide-react'
import { PaymentModal } from '@/components/payments/payment-modal'

type RecordPaymentButtonProps = { className?: string; children?: React.ReactNode; studentId?: string }

/** Drop-in button that opens the "Record a payment" modal from anywhere. */
export function RecordPaymentButton({ className = 'primary-button', children, studentId }: RecordPaymentButtonProps) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button className={className} onClick={() => setOpen(true)}>
        {children ?? <><Plus /> Record Payment</>}
      </button>
      {open && <PaymentModal studentId={studentId} onClose={() => setOpen(false)} />}
    </>
  )
}
