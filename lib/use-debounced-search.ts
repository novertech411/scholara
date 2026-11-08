'use client'

import { useEffect, useRef, useState } from 'react'
import type { ActionResult } from '@/lib/groups/types'

/** Runs `search` shortly after typing stops. Answers to an older search are ignored. */
export function useDebouncedSearch<T>(text: string, search: (text: string) => Promise<ActionResult<T[]>>, minLength = 2) {
  const [results, setResults] = useState<T[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const latest = useRef(0)
  const searchRef = useRef(search)

  useEffect(() => {
    const clean = text.trim()
    const id = ++latest.current
    if (clean.length < minLength) {
      setResults([])
      setLoading(false)
      setError('')
      return
    }
    setLoading(true)
    const timer = setTimeout(async () => {
      try {
        const result = await searchRef.current(clean)
        if (id !== latest.current) return
        setResults(result.ok ? result.data : [])
        setError(result.ok ? '' : result.error)
      } catch {
        if (id === latest.current) setError('Could not search. Please check your connection and try again.')
      } finally {
        if (id === latest.current) setLoading(false)
      }
    }, 250)
    return () => clearTimeout(timer)
  }, [text, minLength])

  return { results, loading, error }
}
