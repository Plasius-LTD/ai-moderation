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
type Captured = Readonly<{ forward: ReadonlyMap<string,string>; reverse: ReadonlyMap<string,string> }>;
const captured = new WeakMap<ReciprocalLexicon,Captured>();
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
/** Capture two independent host-provided plain lexical maps; never synthesize an inverse.
 * Nonlexical entries remain in aggregate counts but cannot qualify a word.
 * The host owns corpus provenance/authority, grammatical and semantic qualification.
 * A handle is in-process only: serialized or caller-fabricated summaries cannot admit text.
 */
export function createReciprocalLexicon(forward: unknown, reverse: unknown): ReciprocalLexicon {
  try {
    const fwd = capture(forward), rev = capture(reverse);
    const fwdCounts = countTargets(fwd), revCounts = countTargets(rev);
    const supported = new Map<string,string>(), inverse = new Map<string,string>();
    let reciprocalEntries = 0;
    for (const [source,target] of fwd) {
      if (rev.get(target) !== source) continue;
      reciprocalEntries++;
      if (!lexical.test(source) || !lexical.test(target) || fwdCounts.get(target) !== 1 || revCounts.get(source) !== 1) continue;
      supported.set(source,target); inverse.set(target,source);
    }
    const lexicon = Object.freeze({summary:Object.freeze({forwardEntries:fwd.size,reverseEntries:rev.size,reciprocalEntries,supportedEntries:supported.size})});
    captured.set(lexicon,Object.freeze({forward:supported,reverse:inverse}));
    return lexicon;
  } catch { throw new TypeError('Invalid reciprocal lexicon'); }
}
/** Internal proof lookup; no untrusted callback or dictionary property reads on admission. */
export function getReciprocalLexicon(value: unknown): Captured | undefined {
  return value !== null && typeof value === 'object' ? captured.get(value as ReciprocalLexicon) : undefined;
}
/** Translate only explicit unique lexical word pairs and bound the intermediate.
 * Return reconstructed exact text or undefined, never a partially translated string.
 */
export function reconstructReciprocalText(lexicon: Captured, text: string, maxUnits: number): string | undefined {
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
