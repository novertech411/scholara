# Scholara

Fee management app for Northbridge Preparatory School, Nigeria. Parents pay by bank transfer or deposit outside the app; staff record it here. Users are often elderly and non-technical. Paystack may come later as an extra method only. Student results are out of scope.

## Working rules
- Read `TASKS.md` at the start of every session, before anything else. It says what is done, what is in progress, and what is next. Claude is the architect: it writes one prompt per task for Gemini (the implementer), reviews Gemini's changes, and updates `TASKS.md` after each step.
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
`isSupabaseConfigured()` in `lib/supabase/config.ts` picks the mode:
- **Demo** (placeholder values): any login works, as mock user Grace Adebayo. Screens show mock data from `lib/data/`. Saving is refused with a plain message, except adjustments, which stay in memory. Groups show a setup notice. Demo has no groups, so the group filter is hidden. Keep this working until the mock data is removed.
- **Live**: Supabase login. The account must link to an active `staff` row through `staff.auth_user_id`. Sign-up alone gives no access.

Sessions, terms and the class list are cached between requests (`getPeriods`, `listClassOptions`); Fee Structure actions clear them with `updateTag`. Screens show the school's current term. There is no period picker in the top bar.

Pages call `requireStaffOrDemo()`, then a live query (`queries.ts`) or its demo twin (`demo.ts`, or `getDemo*`). Both return the same shape, so components have no mode branches.

## Database access
- RLS is on with no policies. The browser never touches the database.
- Pattern: Server Action → `guard(permission)` (`lib/action-helpers.ts`) → service role client (`lib/supabase/admin.ts`). Follow `lib/payments/actions.ts` and `lib/payments/queries.ts`.
- Writes across several rows, and anything needing validation or plain-language errors, go in a Postgres function called with `callRpc`.
- Keep trips to Supabase few and parallel: this is what makes tabs slow. Each route group has a `loading.tsx`. Links in table rows use `prefetch={false}`, or every row renders a whole page in the background.
- Sum money in SQL (see `dashboard_summary`). PostgREST caps table results at 1000 rows, so a sum in the app can silently be wrong. Lists page 50 rows at a time.
- Treat every Server Action argument as untrusted. Take the school ID from the staff record, never the caller.
- New Postgres functions: revoke from `PUBLIC, anon, authenticated` and grant to `service_role` (see the end of `002_payment_groups.sql`).
- `RAISE EXCEPTION` messages are shown to staff, so write them in plain language.
- Migrations: `001_initial_schema.sql`, `002_payment_groups.sql`, `003_core_screens.sql`, `004_bursaries.sql`, `005_group_payment_screens.sql`. Add new numbered files; don't edit applied ones. Keep `database.types.ts` in step by hand.

Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`.

## Routes
| Path | Data | Notes |
|---|---|---|
| `/` | Live or demo | Login. "Forgot password?" is dead. |
| `/dashboard` | Live or demo | `lib/dashboard/queries.ts`. |
| `/dashboard/students` | Live or demo | `?q=`, `?class=`, `?bursary=with\|without`, `?btype=`, `?group=`, `?status=`, `?sort=`, `?page=` (`readStudentFilters`). `?add=1` opens Add Student. |
| `/dashboard/students/[id]` | Live or demo | Tabs: overview, payment history, academic history. Add adjustment, Edit Student, Record Payment, bursary card. |
| `/dashboard/payments` | Live or demo | Individual tab with filters (`readPaymentFilters`: `q, class, btype, status, method, type=individual\|group, from, to, period=s:<id>\|t:<id>, sort, page`) and record-payment modal. Group tab (`?tab=group`) is live only. |
| `/dashboard/payments/[id]` | Live or demo | One receipt, PDF. |
| `/dashboard/payments/group/[id]` | Live | Group receipt, print, PDF. |
| `/dashboard/groups` | Live | List (searchable by name, bursary tag) and create. |
| `/dashboard/groups/[id]` | Live | Members, add/remove, edit, delete, group bursary, history. |
| `/dashboard/groups/[id]/pay` | Live | Group payment in 3 steps: review, enter, confirm. |
| `/dashboard/fee-structure` | Live or demo | Categories, class fees, copy fees, classes, sessions, current term. |
| `/dashboard/settings` | Live or demo | Bursary types: list, create, edit, delete. |
| `/dashboard/reports` | None | Placeholder. |

## Money rules
- Outstanding for one term = class fees − adjustments − bursary − payments that term, never below zero. Order: fee-item adjustments (capped per item), then the bursary (off the standard amounts of the items it covers, capped at what is left), then whole-bill adjustments.
- Adjustments (scholarship, sibling, bursary, other) apply to one fee item or the whole bill (`TOTAL_FEES`, or `fee_category_id` NULL in SQL), capped so the bill never goes below zero.
- Status: Fully Paid, Partially Paid, Unpaid (`getPaymentStatus`).
- Methods: Bank Transfer, Bank Deposit. Format currency with `naira()`, and `ngn()` in PDFs because the PDF fonts have no ₦.
- Never calculate fees inside a component. The rules live in two places, so change both:
  - `lib/student-finance.ts`, pure functions behind the profile and the record-payment form, in both modes
  - `term_student_balances` (now in `004_bursaries.sql`), behind lists, the dashboard and every save
- Round money results to the kobo in TS (`money()` in `student-finance.ts`), or float noise can refuse an exact payment.
- Mock data must stay consistent: `students` in `lib/data/students.ts` stores `fees` and `paid` by hand. `payments` is the current term only; `allPayments` adds 2025/2026 and is what the Payments list shows. Chiamaka (student 3) has the Tuition Scholarship (`bursaries.ts`), so her fees are ₦60,000. Current period is 2026/2027, First Term (`lib/data/school.ts`).

## Bursaries
- A bursary type (percentage or fixed, all fees or chosen fee categories) is set up in Settings. A student has at most one (`student_bursaries`): their own (`individual`) or inherited from their group (`group`). Their own always wins.
- Each term keeps a copy in `term_bursaries`; bills read only that copy. The copy is made when a term becomes current (`set_current_period`) and replaced when a bursary is given, changed or its type edited during the term. Removing one leaves this term's copy, so full fees start next term.
- Removing a student's own bursary falls back to their group's. A group-inherited one can only be removed on the group page or by leaving the group. A type can't be deleted while a student or group has it.
- `record_payment` and `record_group_payment` store `original_fees`, `bursary_name`, `bursary_discount`, `discounted_fees` on each payment for the audit trail.
- Writes go through `lib/bursaries/actions.ts` and take the per-school payment lock.

## Individual payments
- `record_payment` takes the same per-school lock as group payments and uses `payments.request_id`, so a double tap can't pay twice. Current term only. Amounts above the balance are refused.
- `payment_receipt` works out balance-at-the-time: today's fees and adjustments, less payments entered earlier (`created_at`, then receipt number).

## Group payments
- `record_group_payment` saves one `group_payments` row, plus one `payments` row and one `group_payment_allocations` row per student. It saves everything or nothing.
- It takes a per-school lock and uses `request_id`, so a double tap can't pay twice. Reuse both when individual payments become real.
- Balances use the school's current term only. Amounts above a student's balance are refused. There is no credit balance.
- Receipts store names and balances at payment time. Deleting a group keeps its payment history.
- Splitting a total: `lib/group-payments.ts`. Typing one student's amount keeps it and re-shares the rest between the others (`shareRemainder`).
- Each student's share is a normal `payments` row, so the Payments list shows it with a Group tag.

## Roles
`administrator` in the database is "Super Admin" in the UI. Defined in `lib/permissions.ts`.
- Super Admin: everything
- Accountant: record payments, add and edit students, add adjustments, give and remove student bursaries, view and create groups, add/remove members, make group payments. Cannot edit or delete groups (including a group's bursary), change the fee structure, or manage bursary types.
- Proprietor: read-only

Hiding a control is not enough. Server Actions must check the role too.

## UI rules
- Reuse `components/shared/`: `DataTable`, `Modal`, `ConfirmDialog`, `Card`, `Tabs`, `SearchInput`, `PageHeading`, `StatCard`, `EmptyState`, `FilterBar` (a row of dropdowns on desktop, a bottom sheet below 820px, chips, result count). Use classes like `primary-button`, `secondary-button`, `card`. No shadcn for new UI.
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
components/students/             list, profile, adjustments, student form
components/fee-structure/        tabs and modal
components/bursaries/            tag, picker, student card, Settings list and form
lib/auth.ts, auth-actions.ts     current staff, sign in and out
lib/permissions.ts               roles
lib/action-helpers.ts            guard and callRpc for Server Actions
lib/periods.ts                   sessions, terms, current period
lib/groups/                      actions, queries, types
lib/bursaries/                   actions, queries, types, format (labels)
lib/payments/, students/         actions, queries, demo, types
lib/dashboard/, fee-structure/   queries, types (and fee-structure actions)
lib/downloads.ts                 PDFs and CSV
lib/navigation.ts                sidebar items
lib/data/                        mock data
lib/use-debounced-search.ts      search-as-you-type in modals
proxy.ts                         session refresh, guards /dashboard
```

## Build order from here
1. Build Reports, then the rest of Settings.
2. Student promotion: moving to a new session only bills students once they are in a class for it, one at a time through Edit Student.
3. Remove `lib/data/` and demo mode once live is proven.

Decisions:
- Arrears: v1 group payments cover the current term only. After individual payments are live, apply money to the current term first, then the oldest unpaid term forward. `payments` already tracks session and term.
- Overpayments: v1 refuses them with a clear message. If this becomes a real problem, add a `credit_balance` column on `students`.

Roles outside groups are a first version, chosen during the migration. Change them in `lib/permissions.ts`.
