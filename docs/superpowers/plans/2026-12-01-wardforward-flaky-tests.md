# WardForward flaky Workers tests — plan (2026-12-01)

Goal: `npm test` (Workers pool) passes reliably while the machine is busy (other worktrees, a second suite alongside).

## Diagnosis (reproduced 2026-12-01, 26 full runs under load)

Every failure (12 in 26 runs) was `Error: Test timed out in 5000ms.` No assertion failure, no clock, ordering or shared-state flake, no production bug.

| File | Test | D1 stmts | Fails |
|---|---|---|---|
| test/invitations.test.ts | a non-editor gets 403 on every invite route | 238 | 3/26 |
| test/volCron.test.ts | 48h nudge: once, for a verified volunteer… | 357 | 2/26 |
| test/volPublicRoutes.test.ts | more than 20 sign-ups an hour from one IP are refused | 361 | 2/26 |
| test/volCron.test.ts | reminds the day before at 9:00 ward time, once | 241 | 1/26 |
| test/volCron.test.ts | DST > fall back, 2026-11-01… | 325 | 1/26 |
| test/volCancel.test.ts | a token naming ward A but holding ward B's sign-up id -> not found | 236 | 1/26 |
| test/volSignup.test.ts | filling the last spot sends approver_filled exactly once… | 380 | 1/26 |

Causes:
1. Test time tracks D1 statement count (r = 0.97). Per statement: ~1.3 ms alone, ~4.5 ms with two suites, up to ~33 ms under extra load. These tests run 0.35–0.7 s alone, so they hit vitest's default 5 s timeout (never chosen for this suite) at ~240+ statements under load. 63 tests have 200+ statements.
2. `fixture()` costs 97 statements, 53 in `makeWard`, mostly `ensureServiceCategories` (src/lib/serviceCategories.ts:134–175, from createWard src/lib/wards.ts:122): ~24 sequential round trips (a batch + a SELECT per default category).
3. The suite contends with itself: each of 51 files spawns its own workerd (~5 s CPU), up to 23 at once on 24 threads; the heavy files start first, so their opening tests run during the spawn storm.

## Tasks

### Task 1 — one round trip for a new ward's default categories (production, behaviour-preserving)
- `ensureServiceCategories`: build all missing default categories' statements and run them in one `env.DB.batch()` (plus at most one read before/after), keeping the `INSERT OR IGNORE` + `EXISTS` race guard and the exact rows, ids rules, order and values written today.
- Test first: a test that a new ward gets exactly the same category rows (all columns that matter) as before, that a second call is a no-op, and that a ward with some categories already present gets only the missing ones. Assert the statement/round-trip count drops (e.g. via the existing D1 counting approach or `accessQueryCount`-style helper).
- `test/accessQueryCount.test.ts` stays green; re-measure `fixture()` statements and note the number in the commit.

### Task 2 — lighter second ward for cross-ward checks (tests only)
- Where a test builds a second full `fixture()` only to have another ward (e.g. volCancel "a token naming ward A…", volSignup "approve/decline only act on this ward"), use a minimal helper in test/helpers.ts that creates just what the check needs. Same assertions.

### Task 3 — a measured timeout and less self-contention (config)
- `vitest.config.ts`: `testTimeout` set from the measurements, with a comment giving them (worst passing heavy test 8.1 s; worst case ≈ 400 statements × 30 ms ≈ 12 s; so 20 s), like `VOLUME_TEST_TIMEOUT_MS` in test/invitations.test.ts. The volume test keeps its own timeout.
- `maxWorkers` (e.g. `'50%'`) if measurement shows it lowers the slow tail without much wall-time cost; record the before/after in the commit. Keep `isolate` as is.

### Task 4 — docs
- CLAUDE.md "Deploy / develop" flake-rules paragraph: one or two sentences on the cause (time scales with D1 statements under load; the suite timeout and why; keep fixtures lean, don't build a second full fixture just for another ward).

### Task 5 — verification
- `npm test && npm run typecheck` green.
- Full Workers suite 5 runs in a row, each with a second full suite running alongside (max 2 suites at once): 0 failures. Record per-run wall time and the slowest 5 tests in the report.

## Rules
- Never run anything against production (no `--remote`, `deploy`, `secret put`).
- Max 2 test suites at once.
- No production behaviour change beyond Task 1's identical-result speedup.
- No retries, no per-test timeout bumps on individual tests.
