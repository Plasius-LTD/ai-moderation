import { describe,expect,it } from 'vitest';
import { parseStrictResultJson } from '../src/strict-result-json.js';
describe('strict checked-result JSON',()=>{
  it('keeps native string semantics and independent object scopes in nested arrays',()=>{
    const raw=String.raw`{"a":1,"A":2,"nested":[{"a":3},{"a":4},[{"a":5}]],"quoted":"\"a\": { ] }","\uD83D\uDE00":"emoji","a\/b":"slash","__proto__":{"a":6}}`;
    expect(parseStrictResultJson(raw,raw.length)).toEqual(JSON.parse(raw));
    expect(parseStrictResultJson(' {"a" \t\r\n : "a", "b": "a"} ',100)).toEqual({a:'a',b:'a'});
  });
  it.each([
    '{"a":1,"a":2}', '{"nested":[[{"a":1,"a":2}]]}',
    String.raw`{"\u0061":1,"a":2}`,String.raw`{"\uD83D\uDE00":1,"😀":2}`,
    String.raw`{"a\/b":1,"a/b":2}`,'{"__proto__":1,"__proto__":2}',
    '{"":1,"":2}','{"a":1,"a" \t\r\n : 2}',
  ])('rejects decoded repeated key identities without relabelling: %s',raw=>{
    expect(()=>parseStrictResultJson(raw,raw.length)).toThrow(TypeError);
  });
  it('retains the existing UTF-16 boundary and rejects nonwire or syntactically invalid input',()=>{
    const raw='{"text":"😀"}';
    expect(parseStrictResultJson(raw,raw.length)).toEqual({text:'😀'});
    expect(()=>parseStrictResultJson(raw,raw.length-1)).toThrow(TypeError);
    for(const malformed of [null,{},'{','{"x":1,}'])expect(()=>parseStrictResultJson(malformed,100)).toThrow();
    expect(parseStrictResultJson('null',4)).toBeNull();
  });
  it('does not recurse into adversarially nested bounded object/array syntax',()=>{
    const raw='['.repeat(1000)+'{"x":1}'+']'.repeat(1000);
    expect(parseStrictResultJson(raw,raw.length)).toBeDefined();
    const duplicate=raw.replace('{"x":1}','{"x":1,"x":2}');
    expect(()=>parseStrictResultJson(duplicate,duplicate.length)).toThrow(TypeError);
  });
});
