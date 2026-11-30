import type { BursaryAppliesTo, BursaryMode } from '@/lib/types'

/** A bursary type as the Settings page lists it. Ids are UUIDs live and slugs in demo mode. */
export type BursaryType = {
  id: string
  name: string
  mode: BursaryMode
  value: number
  appliesTo: BursaryAppliesTo
  /** Fee category ids, when `appliesTo` is `specific_items`. */
  itemIds: string[]
  itemNames: string[]
  color: string
  studentCount: number
  groupCount: number
}

/** A fee category the bursary form can offer. */
export type FeeItemOption = { id: string; name: string; active: boolean }

export type BursaryTypeInput = {
  /** Empty to create a new type. */
  id: string
  name: string
  mode: string
  value: string
  appliesTo: string
  itemIds: string[]
  color: string
}

/** A value and its label, for filter dropdowns. */
export type FilterOption = { value: string; label: string }
