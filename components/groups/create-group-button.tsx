'use client'

import { useState } from 'react'
import { Plus } from 'lucide-react'
import { GroupFormModal } from '@/components/groups/group-form-modal'

export function CreateGroupButton() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button className="primary-button" onClick={() => setOpen(true)}>
        <Plus /> Create Group
      </button>
      {open && <GroupFormModal onClose={() => setOpen(false)} />}
    </>
  )
}
