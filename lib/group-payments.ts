/*
 * Pure money helpers for the group payment form. Amounts are converted to whole kobo
 * for the arithmetic so that shares always add up exactly to the total.
 */

const toKobo = (amount: number) => Math.round(amount * 100)
const fromKobo = (kobo: number) => kobo / 100

/** Reads "65,000" or "65000.50". Returns null unless it is a valid non-negative amount. */
export function parseAmount(text: string): number | null {
  const cleaned = text.replace(/[,\s₦]/g, '')
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null
  const amount = Number(cleaned)
  return Number.isSafeInteger(toKobo(amount)) && amount < 10_000_000_000 ? amount : null
}

export const sumAmounts = (amounts: number[]) => fromKobo(amounts.reduce((total, amount) => total + toKobo(amount), 0))

/**
 * Shares `total` in proportion to each balance using the largest-remainder method.
 * Shares are whole naira when the total and balances are, so nobody is shown stray kobo.
 * If `total` is more than all the balances, each balance is filled and the rest stays
 * unassigned; the form then tells the user the total is too high.
 */
export function distributeProportionally(total: number, balances: number[]): number[] {
  const owed = balances.map(toKobo)
  const owedTotal = owed.reduce((a, b) => a + b, 0)
  const target = Math.min(toKobo(total), owedTotal)
  if (target <= 0) return balances.map(() => 0)

  const wholeNaira = target % 100 === 0 && owed.every(kobo => kobo % 100 === 0)
  const unit = wholeNaira ? 100 : 1

  const shares = owed.map(kobo => {
    const exact = (target * kobo) / owedTotal
    const share = Math.floor(exact / unit) * unit
    return { share, remainder: exact - share, kobo }
  })

  let left = target - shares.reduce((sum, s) => sum + s.share, 0)
  const byRemainder = shares.map((s, index) => ({ ...s, index })).sort((a, b) => b.remainder - a.remainder || b.kobo - a.kobo)
  while (left > 0) {
    let placed = false
    for (const { index } of byRemainder) {
      if (left <= 0) break
      if (shares[index].share + unit <= shares[index].kobo) {
        shares[index].share += unit
        left -= unit
        placed = true
      }
    }
    if (!placed) break
  }

  return shares.map(s => fromKobo(s.share))
}

/**
 * Shares what is left of `total`, after the amounts typed by hand (`typed[i]` true), between
 * the other students in proportion to what they owe. Typed amounts are kept as they are;
 * an invalid typed amount (null) counts as zero. If the typed amounts already use up the
 * total, the others get nothing and the form reports the difference.
 */
export function shareRemainder(total: number, balances: number[], amounts: (number | null)[], typed: boolean[]): number[] {
  const typedSum = amounts.reduce<number>((sum, amount, i) => (typed[i] ? sum + toKobo(amount ?? 0) : sum), 0)
  const left = Math.max(toKobo(total) - typedSum, 0)
  const others = balances.map((_, i) => i).filter(i => !typed[i])
  const shares = distributeProportionally(fromKobo(left), others.map(i => balances[i]))
  return amounts.map((amount, i) => (typed[i] ? (amount ?? 0) : shares[others.indexOf(i)]))
}

export type AllocationProblem = { kind: 'total' } | { kind: 'too-high' } | { kind: 'over-balance'; index: number } | { kind: 'invalid'; index: number } | { kind: 'mismatch'; difference: number } | null

/** The first thing stopping this payment from being saved, or null if it is ready. */
export function checkAllocations(total: number | null, amounts: (number | null)[], balances: number[]): AllocationProblem {
  if (!total || total <= 0) return { kind: 'total' }
  if (toKobo(total) > balances.reduce((sum, b) => sum + toKobo(b), 0)) return { kind: 'too-high' }

  const invalid = amounts.findIndex(a => a === null)
  if (invalid >= 0) return { kind: 'invalid', index: invalid }

  const over = amounts.findIndex((a, i) => toKobo(a as number) > toKobo(balances[i]))
  if (over >= 0) return { kind: 'over-balance', index: over }

  const difference = toKobo(total) - amounts.reduce<number>((sum, a) => sum + toKobo(a as number), 0)
  return difference === 0 ? null : { kind: 'mismatch', difference: fromKobo(difference) }
}

export const methodValues: Record<string, string> = { 'Bank Transfer': 'bank_transfer', 'Bank Deposit': 'bank_deposit' }
export const methodLabels: Record<string, string> = { bank_transfer: 'Bank Transfer', bank_deposit: 'Bank Deposit' }
