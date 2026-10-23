'use client'

import { useState } from 'react'
import { Download, LoaderCircle } from 'lucide-react'

type DownloadButtonProps = {
  onDownload: () => void | Promise<void>
  children: React.ReactNode
  className?: string
  disabled?: boolean
}

/** Button for generating a file; shows a busy state and reports failures inline. */
export function DownloadButton({ onDownload, children, className = 'primary-button', disabled }: DownloadButtonProps) {
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  const run = async () => {
    setBusy(true)
    setFailed(false)
    try {
      await onDownload()
    } catch (error) {
      console.error(error)
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <span className="download-button">
      <button className={className} onClick={run} disabled={disabled || busy} aria-busy={busy}>
        {busy ? <LoaderCircle className="spin" /> : <Download />}
        {busy ? 'Preparing…' : children}
      </button>
      {failed && <span className="field-error" role="alert">Download failed. Try again.</span>}
    </span>
  )
}
