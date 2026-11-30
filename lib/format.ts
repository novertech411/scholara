export const naira = (value: number) => `₦${value.toLocaleString('en-NG')}`

/** Like `naira`, but renders an em dash for zero / empty amounts. */
export const nairaOrDash = (value: number) => (value ? naira(value) : '—')

/** Signed discount, e.g. -₦10,000. */
export const nairaDiscount = (value: number) => (value ? `-${naira(value)}` : '—')

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** 2026-09-18 → 18 Sep 2026 (built by hand so every runtime prints the same month names). */
export const formatDate = (iso: string) => {
  const [year, month, day] = iso.split('-')
  return `${day} ${months[Number(month) - 1]} ${year}`
}

export const initials = (name: string) =>
  name
    .split(' ')
    .map(part => part[0])
    .join('')

/** An ISO timestamp as the school's local date and time, e.g. 18 Sep 2026, 2:05 pm. */
export const formatDateTime = (iso: string) => {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Lagos', year: 'numeric', month: '2-digit', day: '2-digit', hour: 'numeric', minute: '2-digit', hour12: true }).formatToParts(new Date(iso))
  const get = (type: string) => parts.find(p => p.type === type)?.value ?? ''
  return `${formatDate(`${get('year')}-${get('month')}-${get('day')}`)}, ${get('hour')}:${get('minute')} ${get('dayPeriod').toLowerCase()}`
}

/** Currency for PDFs: the built-in PDF fonts have no ₦ glyph, so use the ISO code. */
export const ngn = (value: number) => `NGN ${value.toLocaleString('en-NG')}`

/** Today as an ISO date (local time), e.g. 2026-10-22. */
export const todayIso = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
