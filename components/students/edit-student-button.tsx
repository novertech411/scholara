'use client'

import { useState } from 'react'
import { Pencil } from 'lucide-react'
import { StudentFormModal } from '@/components/students/student-form-modal'
import type { StudentFormValues } from '@/lib/students/types'
import type { ClassOption } from '@/lib/types'

export function EditStudentButton({ studentId, form, classes }: { studentId: string; form: StudentFormValues; classes: ClassOption[] }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button className="secondary-button" onClick={() => setOpen(true)}>
        <Pencil /> Edit Student
      </button>
      {open && <StudentFormModal studentId={studentId} initial={form} classes={classes} onClose={() => setOpen(false)} />}
    </>
  )
}
