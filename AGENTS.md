# Scholara

School finance app for **Northbridge Preparatory School**. Staff record fees that parents already pay by bank transfer or bank deposit. Paystack is optional later and must not replace those methods. Built for an accountant with little technical experience. Student results are out of scope until finance is done.

Read this file first. Open a listed file only when the task needs it.

## How a payment works

1. Parent pays the school (bank transfer, bank deposit, or later Paystack).
2. Accountant finds the student, enters the amount, picks the method, and saves.
3. The app updates the record, remaining balance, history, and a receipt.
4. Staff see who paid, who still owes, daily and monthly collections, and can print or export.

## What exists

Next.js 16 App Router, React 19, TypeScript, Tailwind 4. Package manager is pnpm. Alias `@/*` → project root. The screens still read `lib/data/`. Supabase is wired beside that, not instead of it: clients in `lib/supabase/`, schema in `supabase/migrations/001_initial_schema.sql`, demo rows in `supabase/seed.sql`. No auth and no RLS policies yet. Writes in the UI still reset on reload.

Demo login: any non-empty email and password on `/` goes to `/dashboard`. Signed-in user is Grace Adebayo, School Accountant (`lib/data/school.ts`).

Currency is naira. Format with `naira()` in `lib/format.ts` (`₦` + `en-NG`).

## Routes

| Path | What it is |
|---|---|
| `/` | Login. `app/page.tsx`, form in `components/auth/login-form.tsx`. |
| `/dashboard` | Overview. Some headline stats are hardcoded (248 students, ₦150,000 today, 186 fully paid). Collected and outstanding totals come from the 6 mock students. |
| `/dashboard/students` | Searchable list. Query param `q`. |
| `/dashboard/students/[id]` | Profile: overview, payment history, academic history. Fees here are calculated, not copied from the list. |
| `/dashboard/payments` | Current-term payments plus a record-payment modal that does not save. |
| `/dashboard/payments/[id]` | One payment, receipt download. |
| `/dashboard/fee-structure` | Categories, class fees, classes, sessions. Edits are local UI state. |
| `/dashboard/reports` | Empty placeholder. |
| `/dashboard/settings` | Empty placeholder. |

Shell: `app/dashboard/layout.tsx` → `components/layout/app-shell.tsx`. Nav is `lib/navigation.ts`. Session and term in the top bar come from `AcademicPeriodProvider` (`components/providers/academic-period-provider.tsx`). Current school period is 2026/2027, First Term (`lib/data/school.ts`).

## Where the money logic lives

`lib/student-finance.ts` is the source of truth for a student’s bill. Do not recompute fees inside a component.

- Class fees for a session: `getClassFees` in `lib/data/fee-structure.ts`. Earlier session 2025/2026 is 90% of current amounts, rounded to ₦500.
- Discounts (scholarship, sibling, bursary, other) reduce a line item or `TOTAL_FEES`. A discount never drives the bill below zero.
- Outstanding for one term = assigned fees − adjustments − payments that term.
- Status: Fully Paid, Partially Paid, or Unpaid (`getPaymentStatus`).
- `students` in `lib/data/students.ts` stores this term’s `fees` / `paid` by hand so the list matches the formula. If you change fees or payments, update those figures too.
- `payments` is the current term only. `allPayments` also includes 2025/2026. Chiamaka and Emeka still owe on that session’s Third Term.

Payment methods today: Bank Transfer, Bank Deposit (`lib/data/payments.ts`).

PDFs and CSV: `lib/downloads.ts` (jspdf). Receipt button and payment-history export call it.

## Folder map

```
app/                  routes only; pages stay thin
components/
  layout/             shell, sidebar, top bar
  dashboard/          overview widgets
  students/           list, profile, adjustments
  payments/           table, modal, receipt
  fee-structure/      four tabs + modal
  shared/             table, card, modal, search, tabs
  auth/  providers/  ui/
lib/
  types.ts            domain types
  student-finance.ts  balances and breakdowns
  payment-details.ts  one receipt + balance after it
  data/               mock school, students, payments, fees, enrollments, adjustments
  format.ts  downloads.ts  navigation.ts
```

Styles: `app/globals.css`, plus `login.css`, `fee-structure.css`, `student-profile.css`, `payment-detail.css`. Most controls use classes such as `primary-button`, not the shadcn `Button`.

## Still to build

- Saving a payment for real, then updating balance, history, and receipt from that save.
- Reports: paid, outstanding, daily, monthly, export and print.
- Settings.
- Paystack as an extra method only.
- A real backend. Do not add one unless asked.
- Student results. Leave this alone.
