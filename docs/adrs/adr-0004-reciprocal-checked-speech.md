# ADR0004: Checked reciprocal text admission before interpersonal speech

Status: Accepted design, Task80; existing Story site2644 / Feature2637 / Epic2636,
inherited hearthward.family-playtest.enabled remains default-off.

If two independently authored lexical dictionaries are incomplete, inconsistent
or not mutual inverses, do not automatically invert or harmonize them, invent language,
or let unsupported original text pass through. The reviewed lexicon, grammar,
meaning-preserving translation and multilingual safety qualification remain
host-owned prerequisites. No private dictionaries/words are distributed here.

Introduce an optional host-neutral reciprocal word-admission contract in the
existing checked-text subpath. Capture bounded plain own-data string maps
separately; reject exotic/accessor/non-string values, do not infer a missing
inverse. Only simple lower-case ASCII word/hyphen tokens with exact reciprocal
and unique mapping in both maps are eligible. Exclude other lexical forms
from admitted pairs and expose only aggregate eligibility counts. A lexicon
with zero admitted pairs rejects before model work. The host is responsible
for separating approved scalar lexical records from metadata, exact asset
revision/authority, grammar, punctuation, names, dialect and corpus quality.
This deterministic narrow contract is not a natural-language translator.

Extend the existing controller with an explicit round-trip check, retaining
the current check API and all default behavior. Classify original English
before translation, permitting the existing faithful checked one-rewrite path
only when authorized; translate the approved text through both explicitly
supplied maps without unknown-term fallback and require byte-identical
reconstructed English. Bound intermediate text by the existing text budget.
Independently classify reconstructed English under fresh authority and
require clear unchanged approval; no additional rewrite. The same existing
physical capacity, monotonic deadline and signal govern the entire operation;
at most four model calls for this optional path, up to three for original
check/rewrite/recheck and one final check. Before use, host must budget all
calls and maintain original speech restrictions. Block on unsupported,
ambiguous, malformed, unsafe, uncertain, disabled, revoked, aborted or
timed-out results without raw text or provider error. Only final approved
English may enter the host's existing immutable room-event approval path.
No TTS, transport, room membership, actor dispatch, grant or production
activation is provided. Translation is not a safety guarantee.

Requirements-first CPU tests use neutral synthetic lexical fixtures, actual
checked controller with synthetic ports, independent complete findings, zero
eligibility/unknown/alias controls, malformed dictionaries, original profanity
rewrite and final profanity/revocation/abort/deadline/capacity. Test actual
private corpus only outside public repo using aggregate counts; no sample
phrases from it. Packed consumers and normal source CI remain required.

### Separate exact complete-utterance proof

The initial lexical bridge cannot express exact authored phrases whose ordering,
inflection or spelling differs between languages. A separate opaque versioned
`reciprocal-utterances/1` handle admits only exact complete source/target strings
from two independently supplied host-reviewed maps; unique reciprocal mappings,
the existing entry and output bounds, and no normalization or productive
grammar are required. The lexical handle stays lexical-only. Exact utterance
originals outside the reviewed domain are blocked before optional moderation
work, never converted into a reviewed phrase by a model. A permitted original
still requires original classification; any allowed faithful rewrite must also
have exact reviewed proof. Reconstructed English receives a new independent
clear check on the same physical operation, deadline, authority and capacity;
no second rewrite or arbitrary translation is introduced. The host owns corpus
provenance, semantic review and eventual TTS admission. Public fixtures use
neutral synthetic strings, never game-specific vocabulary.


### Explicit reviewed recognition spellings

A separate `reviewed-speech-surfaces/1` handle references an existing exact
utterance proof and independently reviewed, exact host-provided aliases. The
construction rule allows an explicitly listed canonical-identical spelling
and only first ASCII letter capitalization, explicit whole-phrase title
capitalization of space-separated words (not all caps), and/or a single
terminal period as variations; it rejects differing words, unlisted forms, questions and
emphasis. Different aliases cannot collide with any source spelling, including
unsupported entries. No generic runtime normalization, alias inference or productive
grammar is provided. We check explicit membership before any model request,
without retrieving a canonical mapping. The original bytes must receive a
clear moderation result; model rewrites cannot create or repair an alias.
Only then is canonical reciprocal English reconstructed and independently
moderated with the original bytes retained for faithful-comparison context.
The same operation deadline, capacity, authority and result bounds remain.
This is not recognition-confidence calibration, language qualification, or
host event/TTS permission; all remain separate and mandatory.
