/** Internal checked-result wire admission. The controller supplies its existing
 * validated UTF-16 limit. Native JSON syntax/escape semantics remain intact.
 * Iterative member tracking is bounded by that raw input; no recursive scan.
 */
export function parseStrictResultJson(raw: unknown, maxUnits: number): unknown {
  if (typeof raw !== 'string' || raw.length > maxUnits) throw new TypeError();
  const parsed: unknown = JSON.parse(raw);
  const scopes: (Set<string> | null)[] = [];
  // Syntax has already been checked. Strings are skipped atomically, so braces,
  // quotes or colons in values cannot affect scopes or create phantom keys.
  for (let i = 0; i < raw.length; i++) {
    const token = raw[i];
    if (token === '{') { scopes.push(new Set<string>()); continue; }
    if (token === '[') { scopes.push(null); continue; }
    if (token === '}' || token === ']') { scopes.pop(); continue; }
    if (token !== '"') continue;
    const start = i;
    while (raw[++i] !== '"') if (raw[i] === '\\') i++;
    let next = i + 1;
    while (raw[next] === ' ' || raw[next] === '\t' || raw[next] === '\r' || raw[next] === '\n') next++;
    if (raw[next] !== ':') continue;
    const members = scopes.at(-1);
    const key: unknown = JSON.parse(raw.slice(start, i + 1));
    if (!members || typeof key !== 'string' || members.has(key)) throw new TypeError();
    members.add(key);
  }
  return parsed;
}
