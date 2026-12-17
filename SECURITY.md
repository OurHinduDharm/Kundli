# Security policy

Report suspected vulnerabilities privately to the owner; never post credentials, exploit details or personal data in public issues.

## Scope

Public free Kundli only. Never include private engine, premium rules, client birth details or signing keys in public code, builds or CI artifacts.

## Maintainer and coding agent requirements

- Review workflow, dependency, release and permission changes separately from feature development. Require relevant passing tests before merge.
- Pin external GitHub Actions to full commit SHAs verified in the upstream repository. Review updates and use least-privilege workflow permissions; disable checkout credential persistence unless needed. Never run untrusted PR code with secrets or elevated privileges.
- Prefer exact dependencies and integrity-checked lockfiles; use reproducible installs and disable install scripts where compatible. Review advisories and transitive dependencies. Do not execute unverified network downloads.
- Keep tokens, keys and sensitive data out of Git, logs, artifacts and public bundles. Use owner-approved integrations, account 2FA, offline recovery codes and protected branches where supported.
- If compromise is suspected, suspend affected releases, revoke affected credentials, review logs, assess exposure and rebuild from reviewed inputs. Never request secrets in chat. Do not rewrite history without owner approval and backup.
- These are requirements, not a claim that all controls are implemented. Preserve existing functionality and verify changes incrementally.
