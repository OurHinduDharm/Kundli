# Kundli CI policy (2027-01-02)

The main branch has nine workflow definitions. The latest observed PR #74 revision ran model, provider, mobile preview, historical lagna and daily gochara checks; the observed longest workflow was about 59 seconds. Earlier revisions repeated the same checks.

- Keep the model test matrix, independent SOFA/ERFA reference, provider smoke, PDF/mobile preview and all scoped astronomical audits. Do not remove evidence tests for speed.
- For the three formerly unfiltered push+PR workflows, automatic push validation is limited to main; PR validation remains unfiltered and manual dispatch is available. This avoids running both push and PR copies for each feature-branch revision. Open a PR or dispatch explicitly for pre-PR feature-branch validation.
- Superseded PR runs of each non-deployment test workflow cancel only within the same workflow and PR number. Manual, scheduled and main-push runs are independent. The publication workflow is untouched.
- Specialized audits remain scoped by their existing paths; do not narrow shared calculation dependencies without evidence. Future choices should compare test inputs, coverage, failure modes and measured timing.
- Validate the relevant workflows and latest PR head before merging. Do not bypass failing checks or change deployment/security rules for speed.

## Follow-up: reviewed prose-only scope

PR #77 established exactly 25 existing Markdown paths under docs and research as non-executable prose. For model tests, pinned provider integration, and mobile/PDF preview, a pure change to this reviewed set skips automatic push and pull_request runs. All other paths, including new notes, source, fixtures, root policy documents, workflow files, and mixed changes, still trigger checks. The list is deliberately exact, not a directory-wide Markdown wildcard. If a test begins to consume one of these notes, remove the relevant exclusion in the same PR. Manual dispatch remains available. Triggered checks keep all original jobs and commands; publication workflow and release gates remain unchanged. This scope is not permission to skip verification for runtime, data, security or dependency changes.

Historical USNO PR inputs use pinned normalized subsets, but live main-push/manual historical-source checks fetch and compare official raw values. PR #76 corrected the remote filename to historic_deltat.data while retaining the local output alias. All four main-push checks passed, with confirmed live source comparison. Preserve failure on missing or divergent live data.
