# Google-only portal 2.8.1: signed in on up to 5 devices (decision 30, 2.8.1 note)

> Orchestrator flow: one implementer ("Plan 2.8.1: five devices"), one reviewer.
> Branch `claude/google-portal-2.8.1`, cut from origin/main 415a794 (2.8 merged).
> Same rules as 2.8:
> - no real names or emails (use example.test / example.com);
> - Sam's sheet is live, so changes are additive only;
> - dist/ is generated and committed;
> - no hub changes, no Word automation, no merge.

Sam (verbatim): "Yes, keep them signed in on up to 5 devices". Also: "I've done enough of section 24,
let's move forward."

## Rule (one rule for every leader token)
Issuing a leader token (`issueLeaderToken_`, used by Google sign-in AND emailed leader links / Send
leader links / Request a leader link) no longer revokes the leader's other live leader tokens.
- At most 5 live leader tokens per leader (normalized email): `LIMITS.leaderTokensPerLeader = 5`, or
  a named constant.
- Issuing a 6th revokes the oldest live one(s), so 5 remain.
- Expired or revoked tokens don't count.
- **Sign out everywhere** still revokes ALL of the leader's tokens.
- Anything else that revokes leader tokens today keeps doing so: removing a Leaders row, if it
  does today. Check, and don't widen or narrow any other revoke path.
- Decision (orchestrator): emailed links follow the same rule, so one rule covers all leader tokens.
  Reason: "Send leader links" to a leader who is signed in elsewhere shouldn't sign them out. The
  rule is simpler to explain, and the cap of 5 still limits stale links.
- Done under the lock already used for issuing. Storage stays as it is (Tokens rows), additive only.
  GP_VERSION bump only if anything in the sheet changes (probably not).

## Tasks
1. Change `issueLeaderToken_` / `issueToken_` (07-tokens.js) to keep up to 5, revoking the oldest
   beyond that. TDD.
2. Tests:
   - two sign-ins on two "devices" both keep working;
   - an emailed link plus a Google sign-in both work;
   - a 6th issue revokes exactly the oldest; expired and revoked tokens are not counted;
   - Sign out everywhere ends all 5;
   - per-leader isolation: another leader's tokens are untouched;
   - normalized email grouping;
   - existing tests that assumed "new link replaces old" are updated with a clear name.
3. Docs:
   - LEADER-GUIDE: you stay signed in on up to 5 devices; signing in on a 6th signs out the oldest;
     Sign out everywhere ends all of them.
   - SETUP-GUIDE §12 test text and any "replaces the older link" wording.
   - FIELD_NOTES for Tokens if they mention replacement.
   - The README line if any.
   - Spec decision 30 gets a "2.8.1" note with Sam's quote.
4. Test-plan rows (DRAFT-8): replacement wording for 24.10 and any other row that says a new link
   ends the old one (search section 1 and section 24 wording in the 2.8 report and the docx text).
   Read the latest draft in F:\!SLRFam\AI\Claude-Apps\Wardest.com\drafts\ as text only (python
   zipfile); never write it.

## Verification
`npm run gp:build`, `node google-portal/build.mjs --check`, `npm test && npm run typecheck`.
