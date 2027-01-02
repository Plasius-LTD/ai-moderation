import { describe, expect, it, vi } from 'vitest';
import { createCheckedTextController, createReciprocalLexicon, type CheckedTextPolicy, type CheckedTextPorts } from '../src/checked-text.js';

// Explicitly synthetic neutral tokens; no actual language vocabulary.
const forward = { alpha: 'token-a', beta: 'token-b' };
const reverse = { 'token-a': 'alpha', 'token-b': 'beta' };
const input = { text: 'alpha beta', context: ['fixture context'] };
const policy: CheckedTextPolicy = { maxTextUnits: 100, maxContextEntries: 2, maxContextUnits: 100, maxResultUnits: 3000, maxActive: 1, operationMs: 1000, minConfidence: 0.9 };
const allowed = { allowed: true, moderationEnabled: true, rewriteEnabled: true };
const findings = (risk?: string) => JSON.stringify({ preservesMeaning: true, findings: ['profanity','threats','harassment','bullying'].map(category => ({category,detected:category===risk,severity:'low',confidence:0.99})) });
const fixture = (ports: Partial<CheckedTextPorts> = {}, limits: Partial<CheckedTextPolicy> = {}) => {
  const classify = vi.fn<NonNullable<CheckedTextPorts['classify']>>(async () => findings());
  const authorize = vi.fn<CheckedTextPorts['authorize']>(async () => allowed);
  const controller = createCheckedTextController({...policy,...limits},{classify,authorize,...ports});
  return {controller,classify,authorize};
};

describe('mandatory checked reciprocal word admission', () => {
  it('captures unique reciprocal mappings without inventing inverse or exposing dictionary text', async () => {
    const a = {...forward, gamma:'collision', delta:'collision', epsilon:'missing', 'two words':'token-c'};
    const b = {...reverse, collision:'gamma', 'token-c':'two words', 'token-d':'beta'};
    const lexicon = createReciprocalLexicon(a,b);
    expect(lexicon.summary).toEqual({forwardEntries:6,reverseEntries:5,reciprocalEntries:4,supportedEntries:1});
    expect(Object.isFrozen(lexicon)).toBe(true);expect(Object.isFrozen(lexicon.summary)).toBe(true);
    expect(JSON.stringify(lexicon)).not.toMatch(/alpha|token-a|gamma|collision/);
    a.alpha='changed';b['token-a']='changed';
    const {controller}=fixture();
    expect(await controller.checkRoundTrip({text:'alpha',context:[]},lexicon)).toEqual({status:'approved',text:'alpha',rewritten:false,checks:2});
    for(const text of ['beta','gamma','delta','epsilon','two words','unknown']){
      expect(await controller.checkRoundTrip({text,context:[]},lexicon)).toEqual({status:'blocked',reason:'uncertain'});
    }
  });

  it('requires original check and an independent final clear check of exact reconstructed text', async () => {
    const lexicon=createReciprocalLexicon(forward,reverse);
    const {controller,classify,authorize}=fixture();
    expect(await controller.checkRoundTrip(input,lexicon)).toEqual({status:'approved',text:'alpha beta',rewritten:false,checks:2});
    expect(classify.mock.calls.map(([request])=>request.stage)).toEqual(['original','recheck']);
    expect(classify.mock.calls.map(([request])=>JSON.parse(request.payload).text)).toEqual([input.text,input.text]);
    expect(authorize).toHaveBeenCalledTimes(4);
    expect(await controller.check(input)).toEqual({status:'approved',text:'alpha beta',rewritten:false,checks:1});
    expect(classify).toHaveBeenCalledTimes(3);
  });

  it('keeps the original faithful rewrite/recheck but does not rewrite reconstructed output twice', async () => {
    const lexicon=createReciprocalLexicon(forward,reverse);
    const classify=vi.fn<NonNullable<CheckedTextPorts['classify']>>()
      .mockResolvedValueOnce(findings('profanity')).mockResolvedValueOnce(findings()).mockResolvedValueOnce(findings());
    const rewrite=vi.fn<NonNullable<CheckedTextPorts['rewrite']>>(async()=>JSON.stringify({text:input.text}));
    const {controller}=fixture({classify,rewrite});
    expect(await controller.checkRoundTrip({text:'fixture unknown original',context:[]},lexicon)).toEqual({status:'approved',text:input.text,rewritten:true,checks:3});
    expect(classify.mock.calls.map(([r])=>r.stage)).toEqual(['original','recheck','recheck']);
    expect(rewrite).toHaveBeenCalledTimes(1);
    const contradiction=fixture({classify:vi.fn<NonNullable<CheckedTextPorts['classify']>>().mockResolvedValueOnce(findings()).mockResolvedValueOnce(findings('profanity')),rewrite});
    expect(await contradiction.controller.checkRoundTrip(input,lexicon)).toEqual({status:'blocked',reason:'unsafe'});
    expect(rewrite).toHaveBeenCalledTimes(1);
  });

  it('rejects unsafe original speech even if its words have reciprocals, and never hides final unsafe or incomplete findings', async () => {
    const lexicon=createReciprocalLexicon(forward,reverse);
    for(const risk of ['threats','harassment','bullying']) {
      const classify=vi.fn<NonNullable<CheckedTextPorts['classify']>>(async()=>findings(risk));
      const {controller}=fixture({classify});
      expect(await controller.checkRoundTrip(input,lexicon)).toEqual({status:'blocked',reason:'unsafe'});
      expect(classify).toHaveBeenCalledTimes(1);
    }
    for(const output of [findings('threats'),'{}',null]){
      const classify=vi.fn<NonNullable<CheckedTextPorts['classify']>>().mockResolvedValueOnce(findings()).mockResolvedValueOnce(output);
      const {controller}=fixture({classify});
      const outcome=await controller.checkRoundTrip(input,lexicon);
      expect(outcome.status).toBe('blocked');expect(JSON.stringify(outcome)).not.toMatch(/alpha|beta|token/);
      expect(classify).toHaveBeenCalledTimes(2);
    }
  });

  it('rejects duplicate final findings even after an exact reciprocal reconstruction and original approval', async () => {
    const ambiguous=findings().replace('"category":"threats","detected":false','"category":"threats","detected":true,"detected":false');
    const classify=vi.fn<NonNullable<CheckedTextPorts['classify']>>().mockResolvedValueOnce(findings()).mockResolvedValueOnce(ambiguous);
    expect(await fixture({classify}).controller.checkRoundTrip(input,createReciprocalLexicon(forward,reverse))).toEqual({status:'blocked',reason:'invalid-response'});
    expect(classify).toHaveBeenCalledTimes(2);
  });

  it('rejects no-pair corpus and forged lexicon before any model work; unknown syntax and bounded expansion fail closed', async () => {
    const {controller,classify}=fixture();
    const empty=createReciprocalLexicon({alpha:'token-a'},{'token-a':'different'});
    expect(empty.summary.supportedEntries).toBe(0);
    expect(await controller.checkRoundTrip(input,empty)).toEqual({status:'blocked',reason:'uncertain'});
    expect(await controller.checkRoundTrip(input,{summary:empty.summary})).toEqual({status:'blocked',reason:'invalid-input'});
    expect(classify).not.toHaveBeenCalled();
    const lexicon=createReciprocalLexicon(forward,reverse);
    for(const text of ['Alpha','alpha!',' alpha','alpha  beta','alpha\tbeta','alpha\nbeta','alpha unknown','αlpha']){
      expect(await controller.checkRoundTrip({text,context:[]},lexicon)).toEqual({status:'blocked',reason:'uncertain'});
    }
    const long='a'.repeat(80),expansion=createReciprocalLexicon({alpha:long},{[long]:'alpha'});
    expect(await controller.checkRoundTrip({text:'alpha alpha',context:[]},expansion)).toEqual({status:'blocked',reason:'uncertain'});
  });

  it('does not execute accessors or accept malformed non-string metadata and oversized maps', () => {
    let reads=0;
    const accessor=Object.defineProperty({},'alpha',{enumerable:true,get(){reads++;return 'token-a';}});
    for(const bad of [null,[],Object.create(forward),accessor,{alpha:12},{alpha:{nested:'token-a'}},{[Symbol('x')]:'token-a'},{alpha:'\ud800'},{alpha:'x\u0000'},{alpha:''},{alpha:'a'.repeat(129)},Object.defineProperty({},'alpha',{value:'token-a'})]){
      expect(()=>createReciprocalLexicon(bad,reverse)).toThrow('Invalid reciprocal lexicon');
    }
    expect(()=>createReciprocalLexicon(Object.fromEntries(Array.from({length:10001},(_,i)=>['k'+i,'x'])),reverse)).toThrow('Invalid reciprocal lexicon');
    expect(reads).toBe(0);
  });

  it('does not renew the deadline on final classification and retains rewrite authorization', async () => {
    const lexicon=createReciprocalLexicon(forward,reverse);
    let now=0;
    const classify=vi.fn<NonNullable<CheckedTextPorts['classify']>>().mockResolvedValueOnce(findings()).mockImplementationOnce(async()=>{now=policy.operationMs;return findings();});
    expect(await fixture({classify,now:()=>now}).controller.checkRoundTrip(input,lexicon)).toEqual({status:'blocked',reason:'timeout'});
    const revocation=vi.fn<CheckedTextPorts['authorize']>()
      .mockResolvedValueOnce(allowed).mockResolvedValueOnce(allowed)
      .mockResolvedValueOnce(allowed).mockResolvedValueOnce(allowed)
      .mockResolvedValueOnce({...allowed,rewriteEnabled:false});
    const rewrites=vi.fn<NonNullable<CheckedTextPorts['rewrite']>>(async()=>JSON.stringify({text:input.text}));
    const afterRewrite=vi.fn<NonNullable<CheckedTextPorts['classify']>>().mockResolvedValueOnce(findings('profanity')).mockResolvedValueOnce(findings());
    expect(await fixture({authorize:revocation,rewrite:rewrites,classify:afterRewrite}).controller.checkRoundTrip(input,lexicon)).toEqual({status:'blocked',reason:'disabled'});
    expect(afterRewrite).toHaveBeenCalledTimes(2);expect(rewrites).toHaveBeenCalledTimes(1);
    const pre=new AbortController();pre.abort();
    const {controller,classify:never}=fixture();
    expect(await controller.checkRoundTrip(input,lexicon,pre.signal)).toEqual({status:'blocked',reason:'aborted'});
    controller.dispose();
    expect(await controller.checkRoundTrip(input,lexicon)).toEqual({status:'blocked',reason:'disposed'});
    expect(never).not.toHaveBeenCalled();
  });

  it('keeps fresh authority and one physical operation across both checks, abort and settlement', async () => {
    const lexicon=createReciprocalLexicon(forward,reverse);
    const auth=vi.fn<CheckedTextPorts['authorize']>().mockResolvedValueOnce(allowed).mockResolvedValueOnce(allowed).mockResolvedValueOnce(allowed).mockResolvedValueOnce({...allowed,allowed:false});
    expect(await fixture({authorize:auth}).controller.checkRoundTrip(input,lexicon)).toEqual({status:'blocked',reason:'not-authorized'});
    const abort=new AbortController();
    let settle!: (value: unknown)=>void;
    let entered!:()=>void;const finalEntered=new Promise<void>(resolve=>{entered=resolve;});
    const classify=vi.fn<NonNullable<CheckedTextPorts['classify']>>().mockResolvedValueOnce(findings()).mockImplementationOnce(()=>new Promise(resolve=>{settle=resolve;entered();}));
    const {controller}=fixture({classify});
    const pending=controller.checkRoundTrip(input,lexicon,abort.signal);await finalEntered;
    expect(controller.activeCount()).toBe(1);
    expect(await controller.check(input)).toEqual({status:'blocked',reason:'capacity'});
    abort.abort();expect(await pending).toEqual({status:'blocked',reason:'aborted'});
    expect(controller.activeCount()).toBe(1);
    settle(findings());await new Promise(resolve=>setTimeout(resolve,1));
    expect(controller.activeCount()).toBe(0);
  });
});
