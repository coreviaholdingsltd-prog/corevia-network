# Corevia Rise — Safe Finalisation Review

**Status:** Review note only. This branch contains documentation only; it does not change application code, Prisma schema, migrations, environment variables, cron schedules, payment settings, or production deployments.

## Scope and source references

This review consolidates the three historical Corevia Rise MVP references reviewed during the project close-out:

1. `corevia-rise-gigs-mvp.cjs` — original Gigs MVP and SQL migration.
2. `corevia-rise-gigs-mvp-v2-download.cjs` — revised Gigs MVP implementation. It is a close revision of the first file, not an independent product specification.
3. `corevia-rise-growth-mvp.cjs` — opportunities directory, official resource links, seven skill missions, and browser-local portfolio progress.

The current delivery/payout foundation is tracked separately in PR #88, **Add guarded Corevia Rise delivery and payout eligibility foundation**.

## What should be retained

- Public opportunities and practical skill-building.
- Client-created gig listings, initially held for moderation.
- Free worker applications; no applicant-paid access fee.
- Contributor assignment only after approved campaign status, clear risk status, and uniquely reconciled verified KES funding.
- Delivery evidence intake without automatic acceptance.
- Payout allocations defaulting to `HELD`.
- Independent delivery review, recipient verification, and release approval.
- A separate payment processor boundary; eligibility must never itself initiate a transfer.

## Findings to resolve before release

### P0 — protect live systems

1. **Keep PR #88 isolated until it is synchronised with current `main` and all checks pass.** The reviewed PR branch was 33 commits ahead and 3 behind `main`, was draft/open, and had no CI runs on its latest reviewed commit.
2. **Do not apply either historical Gigs SQL migration automatically.** They are separate from PR #88 and must be checked against the current Prisma schema and target database before any migration is considered.
3. **Do not add campaign matching to a production cron schedule during the initial release.** PR #88 adds a daily Vercel cron entry. The route is feature-flagged off unless `COREVIA_CAMPAIGN_MATCHING_ENABLED=true`, but the safer rollout is to keep the schedule out until Preview verification and an explicit rollout decision.
4. **Do not connect campaign payouts to the existing Paystack member-withdrawal processor.** Existing member withdrawals and company settlement workflows must remain unchanged.
5. **Keep the Preview database authentication issue as a release blocker.** A failed Preview database connection is not a reason to test against Production or to run migrations against an uncertain database.

### P1 — application correctness and abuse resistance

1. Add a database-enforced rule preventing more than one active delivery submission per assignment. The current endpoint checks for an existing active submission inside a transaction, but the schema does not provide a partial unique constraint for active states. Keep resubmission possible after a prior submission is formally rejected, if that is the approved product rule.
2. Define and enforce allowed state transitions for assignments, delivery submissions, and payout allocations. Avoid arbitrary status changes from client-supplied values.
3. Add role-based server-side authorization for delivery reviewers, recipient verifiers, and release approvers. Do not rely only on email allowlists or client-side visibility.
4. Persist an immutable audit trail for moderation decisions, delivery reviews, recipient verification, release approval, and reversals.
5. Add rate limits and abuse controls to gig posting, applications, assignment responses, and evidence submissions.
6. Add notification/reminder handling for new offers, approaching offer expiry, accepted assignments, delivery review, and final decisions. Do not claim notifications exist until delivery and retry behaviour are tested.
7. Make contributor matching transparent: skill overlap is a ranking signal only, not identity verification, qualification certification, fraud clearance, or a guarantee of work.

### P2 — member experience and reporting

1. Move skill-mission completion from browser-only local storage to authenticated server-side progress, while retaining a graceful offline/read-only fallback if appropriate.
2. Show clear application, offer, delivery, and review states in the member workspace.
3. Show clients the contributor budget and Corevia service fee separately; never subtract the fee from the contributor's agreed budget.
4. Make clear that opportunities do not guarantee selection or earnings and that no worker should pay to apply for a gig.
5. Add operational reporting for pending moderation, expired offers, delivery review backlog, held allocations, and funding discrepancies.

## Required release sequence

1. Rebase/synchronise the delivery/payout work with the latest `main` in an isolated branch; resolve conflicts by preserving existing member and company payment flows.
2. Remove the production cron entry from the candidate change until the rollout is explicitly approved.
3. Complete schema-level concurrency protection and authorization/audit tests.
4. Run unit tests, payment regression tests, Academy audit, lint, and a production build using safe test configuration.
5. Resolve Preview database connectivity and apply migrations only to the verified Preview database.
6. Exercise matching, assignment acceptance/decline, delivery submission, duplicate/concurrent submission, held payout eligibility, and all negative/hold cases in Preview.
7. Confirm that campaign matching remains disabled and no transfer path is callable.
8. Only after all checks pass, request a separate review/approval for merge and staged rollout.

## Explicit non-goals for this review

- No Production deployment or promotion.
- No database migration or schema mutation.
- No change to Paystack credentials, payout flags, withdrawal workers, settlement schedules, wallet balances, or member funds.
- No campaign payment collection, automatic payout release, or transfer execution.
- No external messages or member-facing announcements.

**Acceptance principle:** Corevia Rise may automate discovery and eligible work matching, but money remains protected until funding is reconciled, delivery is independently accepted, the recipient is separately verified, and a distinct authorised person approves release.