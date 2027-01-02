/** Generic, bounded lexical proof. This does not implement language grammar. */
export interface ReciprocalLexiconSummary {
  readonly forwardEntries: number;
  readonly reverseEntries: number;
  readonly reciprocalEntries: number;
  readonly supportedEntries: number;
}
export interface ReciprocalLexicon {
  readonly summary: ReciprocalLexiconSummary;
}
/** Explicit exact complete-utterance proof, never productive grammar. */
export interface ReciprocalUtteranceTable {
  readonly version: 'reciprocal-utterances/1';
  readonly summary: ReciprocalLexiconSummary;
}
/** Explicitly reviewed recognition spellings; no runtime normalization or grammar. */
export interface ReviewedSpeechSurfaceTable {
  readonly version: 'reviewed-speech-surfaces/1';
  readonly reviewedAliases: number;
}
type ReciprocalPairs = Readonly<{ forward: ReadonlyMap<string,string>; reverse: ReadonlyMap<string,string>; sourceKeys: ReadonlySet<string> }>;
type Captured = Readonly<{ mode: 'lexical' | 'exact-utterance' } & ReciprocalPairs>
  | Readonly<{ mode: 'speech-surface'; aliases: ReadonlyMap<string,string> } & ReciprocalPairs>;
const captured = new WeakMap<ReciprocalLexicon | ReciprocalUtteranceTable | ReviewedSpeechSurfaceTable,Captured>();
const maxEntries = 10000;
const maxEntryUnits = 128;
const lexical = /^[a-z]+(?:-[a-z]+)*$/;
function boundedString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= maxEntryUnits
    && value.isWellFormed() && !Array.from(value).some(char => { const code = char.charCodeAt(0); return code < 32 || code === 127; });
}
function capture(value: unknown): Map<string,string> {
  if (!value || typeof value !== 'object' || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) throw new TypeError();
  const keys = Reflect.ownKeys(value);
  if (keys.length > maxEntries) throw new TypeError();
  const result = new Map<string,string>();
  for (const key of keys) {
    if (!boundedString(key)) throw new TypeError();
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || !descriptor.enumerable || !('value' in descriptor) || !boundedString(descriptor.value)) throw new TypeError();
    result.set(key, descriptor.value);
  }
  return result;
}
function countTargets(map: ReadonlyMap<string,string>): Map<string,number> {
  const counts = new Map<string,number>();
  for (const target of map.values()) counts.set(target,(counts.get(target) ?? 0) + 1);
  return counts;
}
function reciprocal(forward: unknown, reverse: unknown, admissible: (value: string)=>boolean) {
  const fwd = capture(forward), rev = capture(reverse);
  const fwdCounts = countTargets(fwd), revCounts = countTargets(rev);
  const supported = new Map<string,string>(), inverse = new Map<string,string>();
  let reciprocalEntries = 0;
  for (const [source,target] of fwd) {
    if (rev.get(target) !== source) continue;
    reciprocalEntries++;
    if (!admissible(source) || !admissible(target) || fwdCounts.get(target) !== 1 || revCounts.get(source) !== 1) continue;
    supported.set(source,target); inverse.set(target,source);
  }
  const summary = Object.freeze({forwardEntries:fwd.size,reverseEntries:rev.size,reciprocalEntries,supportedEntries:supported.size});
  return {summary,forward:supported,reverse:inverse,sourceKeys:new Set([...fwd.keys(),...rev.values()])};
}
/** Capture two independent host-provided plain lexical maps; never synthesize an inverse.
 * Nonlexical entries remain in aggregate counts but cannot qualify a word.
 * The host owns corpus provenance/authority, grammatical and semantic qualification.
 * A handle is in-process only: serialized or caller-fabricated summaries cannot admit text.
 */
export function createReciprocalLexicon(forward: unknown, reverse: unknown): ReciprocalLexicon {
  try {
    const {summary,...pairs} = reciprocal(forward,reverse,value=>lexical.test(value));
    const lexicon = Object.freeze({summary});
    captured.set(lexicon,Object.freeze({mode:'lexical',...pairs}));
    return lexicon;
  } catch { throw new TypeError('Invalid reciprocal lexicon'); }
}
/** Opt-in exact, complete utterance pairs supplied by a host with reviewed
 * source authority. No token composition, normalization, inferred inverse,
 * productive morphology or language claim. Ambiguity remains unsupported.
 */
export function createReciprocalUtteranceTable(forward: unknown, reverse: unknown): ReciprocalUtteranceTable {
  try {
    const {summary,...pairs} = reciprocal(forward,reverse,value=>value.trim()===value);
    const table = Object.freeze({version:'reciprocal-utterances/1' as const,summary});
    captured.set(table,Object.freeze({mode:'exact-utterance',...pairs}));
    return table;
  } catch { throw new TypeError('Invalid reciprocal utterance table'); }
}
/** Capture a host's explicitly reviewed original-to-canonical surface list over
 * an existing exact complete-utterance handle. Canonical spelling may be
 * explicitly reviewed; initial ASCII capitalization, whole-phrase title
 * capitalization of space-separated words, and/or one terminal period can
 * differ. Never infer any unlisted alias.
 * Mapping is used only after original independent moderation has passed.
 * The host still owns acoustic/semantic qualification and provenance.
 */
export function createReviewedSpeechSurfaceTable(utterances: unknown, aliases: unknown): ReviewedSpeechSurfaceTable {
  try {
    const proof = getReciprocalLexicon(utterances);
    if (proof?.mode !== 'exact-utterance') throw new TypeError();
    const reviewed = capture(aliases);
    if (!reviewed.size) throw new TypeError();
    for (const [surface,canonical] of reviewed) {
      if (!/^[a-z]+(?:[ -][a-z]+)*$/.test(canonical) || !proof.forward.has(canonical) || (surface !== canonical && proof.sourceKeys.has(surface))) throw new TypeError();
      const titled = canonical[0]!.toUpperCase() + canonical.slice(1);
      const wordTitle = canonical.replace(/(^| )([a-z])/g, (_match: string, prefix: string, first: string): string => prefix + first.toUpperCase());
      const explicitWordTitle = wordTitle !== canonical.toUpperCase() && (surface === wordTitle || surface === `${wordTitle}.`);
      if (surface !== canonical && surface !== titled && surface !== `${canonical}.` && surface !== `${titled}.` && !explicitWordTitle) throw new TypeError();
    }
    const table = Object.freeze({version:'reviewed-speech-surfaces/1' as const,reviewedAliases:reviewed.size});
    captured.set(table,Object.freeze({mode:'speech-surface',forward:proof.forward,reverse:proof.reverse,sourceKeys:proof.sourceKeys,aliases:reviewed}));
    return table;
  } catch { throw new TypeError('Invalid reviewed speech surface table'); }
}
/** Internal proof lookup; no untrusted callback or dictionary property reads on admission. */
export function getReciprocalLexicon(value: unknown): Captured | undefined {
  return value !== null && typeof value === 'object' ? captured.get(value as ReciprocalLexicon | ReciprocalUtteranceTable | ReviewedSpeechSurfaceTable) : undefined;
}
/** Translate only explicit unique lexical word pairs and bound the intermediate.
 * Return reconstructed exact text or undefined, never a partially translated string.
 */
export function reconstructReciprocalText(lexicon: Captured, text: string, maxUnits: number): string | undefined {
  if (lexicon.mode !== 'lexical') {
    const original = lexicon.mode === 'speech-surface' ? lexicon.aliases.get(text) : text;
    if (original === undefined) return undefined;
    const intermediate = lexicon.forward.get(original);
    if (intermediate === undefined || intermediate.length > maxUnits) return undefined;
    const restored = lexicon.reverse.get(intermediate);
    return restored === original ? restored : undefined;
  }
  const original = text.split(' ');
  const intermediate: string[] = [];
  let units = 0;
  for (const word of original) {
    if (!lexical.test(word)) return undefined;
    const code = lexicon.forward.get(word);
    if (code === undefined) return undefined;
    units += code.length + (intermediate.length === 0 ? 0 : 1);
    if (units > maxUnits) return undefined;
    intermediate.push(code);
  }
  const restored: string[] = [];
  for (const code of intermediate) {
    const word = lexicon.reverse.get(code);
    if (word === undefined) return undefined;
    restored.push(word);
  }
  const result = restored.join(' ');
  return result === text ? result : undefined;
}
