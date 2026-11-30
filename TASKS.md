# Scholara task tracker

Claude is the architect: plans the work, writes one prompt per task, and reviews the result.
Gemini is the implementer: does only what the prompt asks.
Claude keeps this file up to date. Gemini does not edit it.

Status: `todo` · `prompt ready` (sent to Gemini) · `review` (Gemini finished, Claude checking) · `done` · `blocked`

## Now
| ID | Task | Status | Notes |
|---|---|---|---|
| T-01 | Commit the bursaries, filter bar and group screens work | done | Local commit only, not pushed |
| T-02 | Login shows the real reason it failed | done | Gemini implemented, Claude reviewed |
| T-03 | Go live on the new Supabase project | review | Pushed 2026-11-30; check the live site |

### T-03 go-live checklist
- [x] New Supabase project `rsepzijuzjqqnfkfcbdx` has migrations 001–005 and the seed
- [x] Owner login (bella, Super Admin) linked to the school
- [ ] Tested locally: record a payment, create a group and pay for it, give a bursary
- [x] Vercel → Settings → Environment Variables: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` set to the new project (Production)
- [x] `CRON_SECRET` is set on Vercel
- [ ] Supabase → Authentication → URL Configuration: Site URL is the Vercel address
- [ ] Push `main` (deploys), then log in on the live site and repeat the local tests
- [ ] Decide later: remove the seed's sample staff (Grace, Tunde, Amina) and sample students before real use

## Next (in order)
| ID | Task | Why |
|---|---|---|
| T-04 | Cancel a wrong payment (Super Admin, reason required, original kept) | Today a typing mistake is permanent |
| T-05 | Edit or remove a fee adjustment | Same problem as T-04 |
| T-06 | Forgot password | "Forgot password?" link is dead |
| T-07 | Arrears: unpaid fees from past terms carry forward | Old debts disappear when a new term starts |
| T-08 | Move students to the next session | Listed in CLAUDE.md build order |
| T-09 | Reports | Page is a placeholder with a dead button |
| T-10 | Staff management in Settings | Staff are added by hand in Supabase today |
| T-11 | Keep-alive route refuses requests when `CRON_SECRET` is missing | Small security gap |
| T-12 | Tests for the fee rules (TS and SQL agree) | Rules live in two places |
| T-13 | Remove demo mode and `lib/data/` | After live is proven |

## Done
| ID | Date | What | Commit |
|---|---|---|---|
| T-01 | 2026-11-30 | Bursaries, filter bar, group screens, migrations 004–005 | `1294b34` |
| T-02 | 2026-11-30 | Login error messages by cause (Gemini) | see `git log` |

## Decisions
- 2026-11-30: Live moves to the new Supabase project `rsepzijuzjqqnfkfcbdx`. The old project is no longer used.
- 2026-11-30: Claude plans and reviews; Gemini implements from Claude's prompts.
