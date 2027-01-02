# @plasius/ai-moderation

[![npm version](https://img.shields.io/npm/v/@plasius/ai-moderation.svg)](https://www.npmjs.com/package/@plasius/ai-moderation)
[![Build Status](https://img.shields.io/github/actions/workflow/status/Plasius-LTD/ai-moderation/ci.yml?branch=main&label=build&style=flat)](https://github.com/Plasius-LTD/ai-moderation/actions/workflows/ci.yml)
[![coverage](https://img.shields.io/codecov/c/github/Plasius-LTD/ai-moderation)](https://codecov.io/gh/Plasius-LTD/ai-moderation)
[![License](https://img.shields.io/github/license/Plasius-LTD/ai-moderation)](./LICENSE)
[![Code of Conduct](https://img.shields.io/badge/code%20of%20conduct-yes-blue.svg)](./CODE_OF_CONDUCT.md)
[![Security Policy](https://img.shields.io/badge/security%20policy-yes-orange.svg)](./SECURITY.md)
[![Changelog](https://img.shields.io/badge/changelog-md-blue.svg)](./CHANGELOG.md)

Forum, chat, profanity, and enforcement moderation contracts for Plasius AI governance.

## Scope

This package is part of the layered `@plasius/ai-*` package family. It is intentionally bootstrapped with a small public contract surface so implementation can evolve behind tracked Feature/Story/Task work.

## Install

```bash
npm install @plasius/ai-moderation
```

## Usage

```ts
import {
  AI_MODERATION_FEATURE_FLAGS,
  resolveAiModerationDecision,
} from "@plasius/ai-moderation";

const result = resolveAiModerationDecision({
  text: "hello world",
  correlationId: "corr-123",
  channel: "chat",
  featureFlags: {
    [AI_MODERATION_FEATURE_FLAGS.moderation]: true,
  },
});

console.log(result.resolvedDecision);
```

## Moderation Validation

When moderation is enabled, malformed classifier findings fail closed instead of
returning `allow`. Unknown severities, non-finite `signalScore` values, or other
invalid finding payload fields return `moderation-invalid-finding` and resolve to:

- `human-review` when `ai.moderation.human-review.enabled` is on
- `escalate` otherwise

The original findings are preserved in the result for audit visibility.

## Development

```bash
npm install
npm run build
npm test
npm run test:coverage
npm run pack:check
```

## Release Workflow

Protected `main` releases use a two-step flow:

1. Run `.github/workflows/cd.yml` with `bump=patch|minor|major` to open or refresh a `release/vX.Y.Z` prep PR.
2. Merge that PR to `main`.
3. Rerun `.github/workflows/cd.yml` on `main` with `bump=none` to tag, draft the GitHub release, and publish to npm.

## Governance

- Security policy: [SECURITY.md](./SECURITY.md)
- Code of conduct: [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md)
- ADRs: [docs/adrs](./docs/adrs)
- CLA and legal docs: [legal](./legal)

## License

Apache-2.0
<!-- BEGIN PLASIUS RELEASE INTEGRITY -->
## Release integrity

Production package publication runs only from `.github/workflows/cd.yml` on
protected `main`. The job verifies that the prepared commit is still the
current main commit and has an exact successful `ci.yml` push result before it
mutates release state. Pull-request package CI runs on GitHub-hosted capacity;
trusted pushes to `main` pass hosted admission and then run on the explicitly
allowlisted `Public CI - Quarantined` company-managed runner group with Linux
x64 labels. Verify the exact main build job's reported runner group before
preparing an npm release. npm publication runs on GitHub-hosted Node.js 24 with
npm 11.5.1 or newer, uses the protected `production` environment and
short-lived npm OIDC with provenance, and has no long-lived npm write-token
fallback. Rollback disables CD; it never rewrites published package history.
<!-- END PLASIUS RELEASE INTEGRITY -->

## Mandatory checked text (optional)

Import `createCheckedTextController` from `@plasius/ai-moderation/checked-text`
and install its optional peer `@plasius/schema@^1.5.9`. The legacy root remains
peer free and keeps its existing disabled-fallback behavior. The new controller
requires explicit budgets and trusted authorization/classifier/rewriter ports:

```ts
import { createCheckedTextController } from '@plasius/ai-moderation/checked-text';

const checker = createCheckedTextController({
  maxTextUnits: 1024, maxContextEntries: 4, maxContextUnits: 2048,
  maxResultUnits: 4096, maxActive: 2, operationMs: 10000, minConfidence: 0.9,
}, { authorize, classify, rewrite }); // trusted host implementations
const outcome = await checker.check({ text: incomingText, context: [] }, signal);
if (outcome.status === 'approved') {
  // Reauthorize and persist an immutable event before delivery.
}
checker.dispose();
```

Authorization must return exactly three booleans: `allowed`,
`moderationEnabled`, `rewriteEnabled`. Model ports receive frozen versioned
requests (`system`, JSON-quoted `payload`, `stage`, `promptVersion`) and an abort
signal. Return bounded JSON text using the complete four-category contract in
the [design](./docs/design/checked-text.md). Missing, uncertain or unsafe results
block. Mild profanity alone may be faithfully rewritten once, independently
rechecked and approved only with preserved meaning and fresh authorization.

Blocked outcomes contain only fixed reasons. No telemetry, network, model or
paid fallback is included. Timeout/abort does not release capacity until the
underlying port settles; `activeCount()` reports that physical accounting.
Hosts must reauthorize account, audience, flags and lease at event commit and
every synthesis/retrieval. Approval is not an API credential; synthesis should
accept event IDs, never arbitrary client text or client approval claims.
Classifier accuracy and acoustic/device behavior require separate evaluation.


### Optional reciprocal checked speech

Checked classification and rewrite JSON is admitted with decoded-member
uniqueness at every nesting level. Duplicate or escaped-equivalent field keys
are invalid responses, not a last-value selection. Existing result-unit,
classification, faithful rewrite, independent final review and host authority
limits remain unchanged.

The checked-text subpath also exposes `createReciprocalLexicon(forward, reverse)`.
Capture two independently authored, host-approved plain string maps; the
in-process handle exposes only aggregate reciprocal/eligible counts. Only
unique exact reciprocal lower-case ASCII word or hyphenated tokens qualify.
It intentionally does not provide grammatical translation, guess a missing
inverse, pass unknown words through, or publish a language corpus. A corpus
with no eligible pairs is rejected before model work.

For a host with separately reviewed complete phrases, the opt-in
`createReciprocalUtteranceTable(forward, reverse)` returns an opaque
`reciprocal-utterances/1` handle accepted by the same `checkRoundTrip` method.
Both maps must independently contain the exact reciprocal, unique phrase.
The original utterance must itself be in this table before moderation; an
unreviewed original cannot be relabelled by a model rewrite. Any approved
faithful rewrite must also have its own exact reviewed reciprocal. No
normalization, token composition, productive grammar or inferred vocabulary
occurs. Original and independent final moderation, authority, operation and
result bounds stay unchanged. This does not change the lexical-only handle or
authorize delivery.

For individually reviewed recognition spellings, `createReviewedSpeechSurfaceTable(utterances, aliases)`
accepts an existing exact utterance handle and a plain map of exact surface to
canonical English. A spelling may differ only by capitalization of the first
ASCII letter, explicit whole-phrase title capitalization of space-separated
words (not all caps), and/or one final period; no unlisted variant, case-folding,
question, emphasis or changed words is accepted. An alias must have unique
reviewed reciprocal canonical proof. A canonical-identical spelling may
be explicitly listed, but a different alias must not conflict with any source
spelling.
`reviewed-speech-surfaces/1` admits only its explicit surface list (not even
unlisted canonical strings). The exact original bytes must pass moderation
before mapping; rewrites are disallowed for this surface handle. The reciprocal
canonical output receives its own independent classification under fresh
host authority, retaining the original bytes for faithful comparison. This is
recognition spelling admission, not STT confidence or semantic qualification.

Use `controller.checkRoundTrip({text, context}, lexicon, signal)` explicitly
when the host has approved the required corpus and budget. The ordinary
`check` API is unchanged. The round-trip path checks the original text first
(including the existing one faithful profanity rewrite and recheck when
allowed), reconstructs exactly that approved text through both lexical maps,
then checks it independently under fresh authority without a second rewrite.
Unsupported text, including unreviewed punctuation, unsupported names, unpaired terms,
or ambiguous codes, is blocked. The same operation deadline and physical
capacity apply throughout; reserve for up to four model calls, rather than
the ordinary check's three. No intermediate or rejected text is returned.

The final approved text remains a proposal for host-authorized event commit
and checked TTS, not a room or speech credential. The host must retain its
existing recipient, consent, account, lease, budget and moderation controls.
Translation alone does not guarantee safe speech. This narrow gate is not
production language qualification. See [ADR0004](docs/adrs/adr-0004-reciprocal-checked-speech.md).
