# Mandatory checked text

An optional `@plasius/ai-moderation/checked-text` controller owns a bounded
check–rewrite–recheck flow. Root decision contracts remain unchanged. The host
supplies trusted authorization and model ports; no transport, model, storage,
telemetry, credentials, account identifiers or delivery authority are embedded.
Schema validates complete model contracts; bounded own-data capture precedes it.

`createCheckedTextController(policy, ports)` captures explicit limits and trusted
callbacks. `check({text, context}, signal?)` returns an immutable approved text or
fixed blocked reason. `activeCount()` counts physical operations; `dispose()`
permanently cancels them. Invalid configuration throws a fixed TypeError.
Limits: text 1..4096 UTF-16 units; context entries 0..16 and total units 0..8192;
model result 64..16384 units; active operations 1..16; operation 10..30000ms;
minimum confidence 0.5..1. Text must be nonblank, well-formed Unicode without
C0 controls other than tab/newline. Context entries follow the same text rule.

Authorization returns exactly `{allowed, moderationEnabled, rewriteEnabled}`
booleans before each model call and final approval. Missing/disabled/revoked
checking blocks; the legacy disabled-fallback allow is never admitted. Model
ports return bounded JSON strings. Classifications contain exactly four unique
findings for profanity, threats, harassment and bullying, each with detected,
severity and finite confidence, plus preservesMeaning. Clear findings must use
low severity. Every confidence must meet policy. Missing, extra, contradictory
or malformed results block. Only mild (low/medium) profanity alone may receive
one faithful rewrite when currently authorized. Candidate text must then pass a
second complete independent check against the original and preserve meaning.
Rewrite permission must remain enabled before recheck and at final approval.
At most three model calls. Existing moderation decision policy is reused after
complete validation. No dialogue generation is performed.

Requests contain a versioned public system instruction and JSON-quoted payload;
original/context are untrusted data. They are never instructions. Prompt design
cannot prove classifier accuracy: adversarial model evaluation is a host gate.

A single monotonic deadline covers authorization and models. Abort/timeout
returns promptly. Capacity remains held until uncooperative promises settle;
late resolutions/rejections are observed and cannot approve. Disposal cancels
all operations, prevents new work and retains physical accounting until drain.
Trusted synchronous ports cannot be preempted. Clock must be synchronous, finite
and monotonic. Noncooperative callbacks may hold all capacity until restarted.

Blocked results contain no speech or producer error. Approved text is not a
credential. Host must commit an immutable authorized event, recheck current
account/audience/lease/flag on delivery and accept event IDs for synthesis,
never arbitrary client text or client claims of approval. No history/cache is
retained by this controller. Optional Schema peer is required only for this
leaf; importing the legacy root requires no peer or new behavior.

Tests cover safe text, rewrite and recheck, malformed/unsafe/uncertain outcomes,
fresh authorization, input budgets and data descriptors, physical capacity,
timeout/abort/disposal/clock, privacy, and root fallback compatibility. Packed
ESM/CJS/declarations and native browser stub checks are required; these establish
protocol behavior, not real model accuracy, microphone quality or deployment.
