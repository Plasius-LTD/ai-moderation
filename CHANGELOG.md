# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

- **Added**
  - (placeholder)

- **Changed**
  - (placeholder)

- **Fixed**
  - (placeholder)

- **Security**
  - (placeholder)

## [0.5.0] - 2027-01-02

- **Added**
  - Explicit canonical-identical recognition spelling in reviewed reciprocal
    speech-surface lists, with unchanged original and final checks.
  - Explicitly reviewed complete phrase title capitalization in the same
    bounded speech-surface proof; no automatic case folding or all-caps aliases.

- **Changed**
  - (placeholder)

- **Fixed**
  - (placeholder)

- **Security**
  - (placeholder)

## [0.4.0] - 2027-01-02

- **Added**
  - Opt-in versioned exact complete-utterance reciprocal proof through the same
    checked-text controller; unsupported originals cannot be model-relabeled.
  - Opt-in reviewed recognition spelling aliases for exact utterances; original
    bytes must pass moderation before canonical mapping and independent final
    checking, with no rewrite or inferred aliases.

- **Changed**
  - (placeholder)

- **Fixed**
  - Fail closed on ambiguous duplicate decoded member names in checked
    classification and rewrite JSON before schema admission.

- **Security**
  - (placeholder)

## [0.3.0] - 2027-01-02

- **Added**
  - Optional bounded reciprocal lexical admission and independent final speech recheck in checked-text (#80).

- **Changed**
  - (placeholder)

- **Fixed**
  - (placeholder)

- **Security**
  - (placeholder)

## [0.2.0] - 2026-12-28

- **Added**
  - Optional mandatory checked-text controller with bounded model ports, complete safety checks, one faithful rewrite/recheck, fresh authorization and cancellation accounting.

- **Changed**
  - (placeholder)

- **Fixed**
  - Route trusted main CI through the approved public runner group before npm release qualification (#37).

- **Security**
  - (placeholder)

## [0.1.16] - 2026-12-13

- Refresh npm dependency lockfile to current supported stable versions (weekly maintenance, 2026-12-13).

- **Added**
  - (placeholder)

- **Changed**
  - (placeholder)

- **Fixed**
  - (placeholder)

- **Security**
  - (placeholder)

## [0.1.15] - 2026-12-06

- Refresh npm dependency lockfile to current supported stable versions (weekly maintenance, 2026-12-06).

- Refresh npm dependency lockfile to current supported stable versions (weekly maintenance, 2026-11-29).

- **Added**
  - (placeholder)

- **Changed**
  - (placeholder)

- **Fixed**
  - (placeholder)

- **Security**
  - (placeholder)

## [0.1.14] - 2026-11-22

- Refresh supported npm dependency and security tooling baselines; preserve runtime API contracts (weekly maintenance, 2026-11-22).

- **Added**
  - (placeholder)

- **Changed**
  - (placeholder)

- **Fixed**
  - (placeholder)

- **Security**
  - (placeholder)

## [0.1.13] - 2026-10-25

- Refresh npm dependency lockfile to current supported stable versions (weekly maintenance, 2026-10-25).

- **Added**
  - (placeholder)

- **Changed**
  - (placeholder)

- **Fixed**
  - (placeholder)

- **Security**
  - (placeholder)

## [0.1.12] - 2026-10-18

- Refresh npm dependency lockfile to current supported stable versions (weekly maintenance, 2026-10-18).

- **Added**
  - (placeholder)

- **Changed**
  - (placeholder)

- **Fixed**
  - (placeholder)

- **Security**
  - (placeholder)

## [0.1.11] - 2026-10-11

- Refresh npm dependency lockfile to current supported stable versions (weekly maintenance, 2026-10-11).

- **Added**
  - (placeholder)

- **Changed**
  - (placeholder)

- **Fixed**
  - (placeholder)

- **Security**
  - (placeholder)

## [0.1.10] - 2026-10-04

- Refresh npm dependency lockfile to current supported stable versions (weekly maintenance, 2026-10-04).

- **Added**
  - (placeholder)

- **Changed**
  - (placeholder)

- **Fixed**
  - (placeholder)

- **Security**
  - (placeholder)

## [0.1.9] - 2026-09-28

- Limit remote npm cache exports to disposable GitHub-hosted CI jobs so persistent runner cleanup cannot delay validated releases.

- Refresh npm dependency lockfile to current supported stable versions (weekly maintenance, 2026-09-28).

- **Added**
  - (placeholder)

- **Changed**
  - (placeholder)

- **Fixed**
  - (placeholder)

- **Security**
  - Refreshed the lockfile to remove the vulnerable Vitest toolchain dependency chain.
  - (placeholder)

## [0.1.8] - 2026-08-30

- **Added**
  - (placeholder)

- **Changed**
  - Restored exact-main npm publication on a GitHub-hosted runner through
    short-lived OIDC, with an enforced Node/npm runtime and no long-lived
    write-token fallback.
  - Moved public package CI to GitHub-hosted capacity so internal and external
    branches cannot queue on or execute against company-managed runners.
  - (placeholder)

- **Fixed**
  - (placeholder)

- **Security**
  - Pinned patched transitive npm dependencies to clear the current audit baseline.
  - (placeholder)

## [0.1.7] - 2026-06-28

- **Added**
  - (placeholder)

- **Changed**
  - (placeholder)

- **Fixed**
  - (placeholder)

- **Security**
  - Moderation now fails closed for malformed classifier findings instead of returning `allow` or `moderation-pass`.

## [0.1.6] - 2026-06-28

- **Added**
  - (placeholder)

- **Changed**
  - Refreshed development dependency baselines to `@types/node@26.0.1`, `@typescript-eslint/*@8.62.0`, `eslint@10.6.0`, `globals@17.7.0`, and `vitest@4.1.9`.

- **Fixed**
  - (placeholder)

- **Security**
  - (placeholder)

## [0.1.5] - 2026-06-22

- **Added**
  - (placeholder)

- **Changed**
  - (placeholder)

- **Fixed**
  - (placeholder)

- **Security**
  - (placeholder)

## [0.1.4] - 2026-06-22

- **Added**
  - (placeholder)

- **Changed**
  - (placeholder)

- **Fixed**
  - (placeholder)

- **Security**
  - (placeholder)

## [0.1.3] - 2026-05-20

- **Added**
  - Added moderation decision outcomes, finding models, and redaction/escation policy resolution helpers.

- **Changed**
  - Added feature-flag-gated moderation decision contracts with audit metadata and human-review escalation paths.

- **Fixed**
  - Release automation now prepares version/changelog updates on a release PR before publishing from protected `main`.
  - (placeholder)

- **Security**
  - Redaction requests now escalate without returning transformed text when the redaction flag is disabled.

## [0.1.2] - 2026-05-13

- **Added**
  - (placeholder)

- **Changed**
  - Refreshed dependencies to the latest stable published versions.
  - (placeholder)

- **Fixed**
  - (placeholder)

- **Security**
  - (placeholder)

## [0.1.1] - 2026-05-13

- Added initial public package scaffold with governance, legal, docs, build, test, and pack-check baselines.


[0.1.1]: https://github.com/Plasius-LTD/ai-moderation/releases/tag/v0.1.1
[0.1.2]: https://github.com/Plasius-LTD/ai-moderation/releases/tag/v0.1.2
[0.1.3]: https://github.com/Plasius-LTD/ai-moderation/releases/tag/v0.1.3
[0.1.4]: https://github.com/Plasius-LTD/ai-moderation/releases/tag/v0.1.4
[0.1.5]: https://github.com/Plasius-LTD/ai-moderation/releases/tag/v0.1.5
[0.1.6]: https://github.com/Plasius-LTD/ai-moderation/releases/tag/v0.1.6
[0.1.7]: https://github.com/Plasius-LTD/ai-moderation/releases/tag/v0.1.7
[0.1.8]: https://github.com/Plasius-LTD/ai-moderation/releases/tag/v0.1.8
[0.1.9]: https://github.com/Plasius-LTD/ai-moderation/releases/tag/v0.1.9
[0.1.10]: https://github.com/Plasius-LTD/ai-moderation/releases/tag/v0.1.10
[0.1.11]: https://github.com/Plasius-LTD/ai-moderation/releases/tag/v0.1.11
[0.1.12]: https://github.com/Plasius-LTD/ai-moderation/releases/tag/v0.1.12
[0.1.13]: https://github.com/Plasius-LTD/ai-moderation/releases/tag/v0.1.13
[0.1.14]: https://github.com/Plasius-LTD/ai-moderation/releases/tag/v0.1.14
[0.1.15]: https://github.com/Plasius-LTD/ai-moderation/releases/tag/v0.1.15
[0.1.16]: https://github.com/Plasius-LTD/ai-moderation/releases/tag/v0.1.16
[0.2.0]: https://github.com/Plasius-LTD/ai-moderation/releases/tag/v0.2.0
[0.3.0]: https://github.com/Plasius-LTD/ai-moderation/releases/tag/v0.3.0
[0.4.0]: https://github.com/Plasius-LTD/ai-moderation/releases/tag/v0.4.0
[0.5.0]: https://github.com/Plasius-LTD/ai-moderation/releases/tag/v0.5.0
