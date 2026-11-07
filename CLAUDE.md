# Scholara

Fee management app for Northbridge Preparatory School, Nigeria. Parents pay by bank transfer or deposit outside the app; staff record it here. Users are often elderly and non-technical. Paystack may come later as an extra method only. Student results are out of scope.

## Working rules
- This file is the map. Open only the files a task needs. Search before reading whole folders.
- Never read unless the task is about them: `pnpm-lock.yaml`, `package-lock.json`, `lib/supabase/database.types.ts`, `supabase/seed.sql`, `.next/`, `node_modules/`, `tsconfig.tsbuildinfo`.
- `app/globals.css` has very long lines. Search it instead of reading it.
- Don't commit or push unless asked. Pushing `main` can deploy to Vercel. Never commit `.env.local`.
- When a task changes routes, data flow or rules, update this file in the same change. Keep it short.

## Commands
The shell's default Node 18 is too old, and pnpm is missing from its PATH. Run first:
`export PATH=$HOME/.nvm/versions/node/v22.23.2/bin:$PATH`
- Typecheck: `npx tsc --noEmit` (required: `next.config.mjs` ignores type errors during builds)
- Build: `npx next build`
- Dev: `npx next dev`

There is no test runner in the project. Use pnpm for dependencies, and keep `pnpm-lock.yaml` in sync or Vercel fails.

## Stack
Next.js 16 App Router, React 19, TypeScript, Tailwind 4, Supabase, jsPDF. Alias `@/*` is the project root. Pages in `app/` stay thin. Next.js 16 uses `proxy.ts`, not `middleware.ts`.

## Data and modes
Most screens read mock data from `lib/data/`, and their edits reset on reload. Groups are the only feature using Supabase.

`isSupabaseConfigured()` in `lib/supabase/config.ts` picks the mode:
- **Demo** (placeholder values, the current `.env.local`): any login works, as mock user Grace Adebayo. Groups show a setup notice. Keep this working until the mock data is removed.
- **Live**: Supabase login. The account must link to an active `staff` row through `staff.auth_user_id`. Sign-up alone gives no access.

No real Supabase project is connected yet. Migrations have only run on local Postgres.

## Database access
- RLS is on with no policies. The browser never touches the database.
- Pattern: Server Action → `getCurrentStaff()` → `can(role, permission)` → service role client (`lib/supabase/admin.ts`). Follow `lib/groups/actions.ts` and `lib/groups/queries.ts`.
- Treat every Server Action argument as untrusted. Take the school ID from the staff record, never the caller.
- New Postgres functions: revoke from `PUBLIC, anon, authenticated` and grant to `service_role` (see the end of `002_payment_groups.sql`).
- `RAISE EXCEPTION` messages are shown to staff, so write them in plain language.
- Migrations: `001_initial_schema.sql`, `002_payment_groups.sql`. Add new numbered files; don't edit applied ones. Keep `database.types.ts` in step by hand.

Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`.

## Routes
| Path | Data | Notes |
|---|---|---|
| `/` | Live or demo | Login. "Forgot password?" is dead. |
| `/dashboard` | Mock | Many figures are hardcoded in `app/dashboard/page.tsx`. |
| `/dashboard/students` | Mock | Search with `?q=`. Add Student and Filters are dead. |
| `/dashboard/students/[id]` | Mock | Tabs: overview, payment history, academic history. Adjustments are local. Edit Student is dead. |
| `/dashboard/payments` | Mixed | Individual tab is mock, and its record-payment modal does not save. Group tab (`?tab=group`) is live. |
| `/dashboard/payments/[id]` | Mock | One receipt, PDF. |
| `/dashboard/payments/group/[id]` | Live | Group receipt, PDF. |
| `/dashboard/groups` | Live | List and create. |
| `/dashboard/groups/[id]` | Live | Members, add/remove, edit, delete, history. |
| `/dashboard/groups/[id]/pay` | Live | Group payment form. |
| `/dashboard/fee-structure` | Mock, local | Categories, class fees, classes, sessions. |
| `/dashboard/reports`, `/settings` | None | Placeholders. |

## Money rules
- Outstanding for one term = class fees − adjustments − payments that term, never below zero.
- Adjustments (scholarship, sibling, bursary, other) apply to one fee item or the whole bill (`TOTAL_FEES`, or `fee_category_id` NULL in SQL), capped so the bill never goes below zero.
- Status: Fully Paid, Partially Paid, Unpaid (`getPaymentStatus`).
- Methods: Bank Transfer, Bank Deposit. Format currency with `naira()`, and `ngn()` in PDFs because the PDF fonts have no ₦.
- Never calculate fees inside a component. The rules live in two places, so change both:
  - `lib/student-finance.ts` for mock screens
  - `term_student_balances` in `002_payment_groups.sql` for Supabase
- Mock data must stay consistent: `students` in `lib/data/students.ts` stores `fees` and `paid` by hand. `payments` is the current term only; `allPayments` adds 2025/2026. Current period is 2026/2027, First Term (`lib/data/school.ts`).

## Group payments
- `record_group_payment` saves one `group_payments` row, plus one `payments` row and one `group_payment_allocations` row per student. It saves everything or nothing.
- It takes a per-school lock and uses `request_id`, so a double tap can't pay twice. Reuse both when individual payments become real.
- Balances use the school's current term only. Amounts above a student's balance are refused. There is no credit balance.
- Receipts store names and balances at payment time. Deleting a group keeps its payment history.
- Splitting a total: `lib/group-payments.ts`.

## Roles
`administrator` in the database is "Super Admin" in the UI. Defined in `lib/permissions.ts`, for groups only so far.
- Super Admin: everything
- Accountant: view and create groups, add/remove members, make payments. Cannot edit or delete groups.
- Proprietor: read-only

Hiding a control is not enough. Server Actions must check the role too.

## UI rules
- Reuse `components/shared/`: `DataTable`, `Modal`, `ConfirmDialog`, `Card`, `Tabs`, `SearchInput`, `PageHeading`, `StatCard`, `EmptyState`. Use classes like `primary-button`, `secondary-button`, `card`. No shadcn for new UI.
- Every screen must work on phones: 44px minimum touch targets, 16px text below 820px, single-column forms, full-screen modals below 640px. Plain wording, and confirm destructive actions.
- `DataTable` stacks into cards below 640px using each column's string `header` as the label. Add the `wrap-table` class to tables that clip on desktop.
- `app/responsive.css` loads after `globals.css`. Route CSS loads later still, so prefix selectors with `body` when they must beat it.
- Mobile testing: compare overflow with the real viewport width. Mobile emulation widens `innerWidth` and hides overflow.

## Where things are
```
app/responsive.css               mobile layer
components/layout/               shell, sidebar, top bar
components/groups/               group UI and groups.css
components/payments/             table, modal, receipt
components/students/             list, profile, adjustments
components/fee-structure/        tabs and modal
lib/auth.ts, auth-actions.ts     current staff, sign in and out
lib/permissions.ts               roles
lib/groups/                      actions, queries, types
lib/downloads.ts                 PDFs and CSV
lib/navigation.ts                sidebar items
lib/data/                        mock data
proxy.ts                         session refresh, guards /dashboard
```

## Build order from here
1. Connect Supabase, and test login, roles and groups.
2. Move students, profiles, payments and receipts to Supabase.
3. Make Record Payment save, with real student search.
4. Save adjustments and Fee Structure changes.
5. Replace hardcoded dashboard figures.
6. Add create and edit student.
7. Build Reports, then Settings.

Decisions:
- Arrears: v1 group payments cover the current term only. After individual payments are live, apply money to the current term first, then the oldest unpaid term forward. `payments` already tracks session and term.
- Overpayments: v1 refuses them with a clear message. If this becomes a real problem, add a `credit_balance` column on `students`.

Undecided: what each role can do outside groups.
