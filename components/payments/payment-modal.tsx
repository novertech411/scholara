'use client'

import { ChevronDown, ChevronRight, Search } from 'lucide-react'
import { Avatar } from '@/components/shared/avatar'
import { Modal } from '@/components/shared/modal'
import { paymentMethods } from '@/lib/data/payments'

export function PaymentModal({ onClose }: { onClose: () => void }) {
  return (
    <Modal
      eyebrow="Manual record · Demo mode"
      title="Record a payment"
      description="Enter a school fee payment received by bank transfer or deposit."
      onClose={onClose}
      footer={
        <>
          <button className="secondary-button" onClick={onClose}>Cancel</button>
          <button className="primary-button" onClick={onClose}>Continue <ChevronRight /></button>
        </>
      }
    >
      <div className="stepper">
        <span className="current">1 <small>Find student</small></span><i />
        <span>2 <small>Payment details</small></span><i />
        <span>3 <small>Confirm</small></span>
      </div>
      <label>Student</label>
      <div className="modal-select">
        <Search />
        <span>Select a student by name or admission number</span>
        <ChevronDown />
      </div>
      <div className="student-review">
        <Avatar name="Amara Okafor" />
        <div>
          <strong>Amara Okafor</strong>
          <span>NPS/24/001 · JSS 2</span>
        </div>
        <b>Outstanding: ₦0</b>
      </div>
      <div className="form-grid">
        <label>Amount received<input placeholder="e.g. 65,000" /></label>
        <label>Payment method<select>{paymentMethods.map(m => <option key={m}>{m}</option>)}</select></label>
        <label>Payment date<input type="date" defaultValue="2026-09-18" /></label>
        <label>Transaction reference<input placeholder="Optional bank reference" /></label>
      </div>
    </Modal>
  )
}
