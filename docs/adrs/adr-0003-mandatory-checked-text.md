# ADR-0003: Optional mandatory checked-text controller

- Status: Accepted
- Date: 2026-12-26

## Context

The existing moderation resolver intentionally permits disabled fallback. A
mandatory speech boundary needs complete model findings and fresh authority,
with a bounded faithful rewrite and independent recheck before delivery.

## Decision

Add the optional checked-text entry described in [the design](../design/checked-text.md).
Reuse Schema and the existing decision policy after fail-closed validation.
Public versioned prompts and orchestration stay reusable; model transport and
host event/account/audience authority remain separate. Preserve root behavior.
Timeout cancellation retains capacity until physical work settles.

## Consequences

Hosts need an authorized provider adapter and approved-event delivery path.
Library approval cannot authorize API access or demonstrate classifier quality.
No provider, paid fallback or telemetry is introduced. Rollout inherits the
host remotely controlled feature and must fail closed when checking is off.
