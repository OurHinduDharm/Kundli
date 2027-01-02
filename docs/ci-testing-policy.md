# Kundli CI policy (2027-01-02)

The main branch has nine workflow definitions. The latest observed PR #74 revision ran model, provider, mobile preview, historical lagna and daily gochara checks; the observed longest workflow was about 59 seconds. Earlier revisions repeated the same checks.

- Keep the model test matrix, independent SOFA/ERFA reference, provider smoke, PDF/mobile preview and all scoped astronomical audits. Do not remove evidence tests for speed.
- For the three formerly unfiltered push+PR workflows, automatic push validation is limited to main; PR validation remains unfiltered and manual dispatch is available. This avoids running both push and PR copies for each feature-branch revision. Open a PR or dispatch explicitly for pre-PR feature-branch validation.
- Superseded PR runs of each non-deployment test workflow cancel only within the same workflow and PR number. Manual, scheduled and main-push runs are independent. The publication workflow is untouched.
- Specialized audits remain scoped by their existing paths; do not narrow shared calculation dependencies without evidence. Future choices should compare test inputs, coverage, failure modes and measured timing.
- Validate the relevant workflows and latest PR head before merging. Do not bypass failing checks or change deployment/security rules for speed.
