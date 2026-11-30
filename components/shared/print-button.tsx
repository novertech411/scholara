'use client'

import { Printer } from 'lucide-react'

/** Opens the browser's print dialog. Pages mark what to print with `.print-area`. */
export function PrintButton({ className = 'secondary-button' }: { className?: string }) {
  return <button type="button" className={className} onClick={() => window.print()}><Printer /> Print</button>
}
