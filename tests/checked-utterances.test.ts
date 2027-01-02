import {describe,expect,it,vi} from 'vitest';
import {createCheckedTextController,createReciprocalUtteranceTable,createReciprocalLexicon,type CheckedTextPolicy,type CheckedTextPorts} from '../src/checked-text.js';
// Neutral synthetic fixture, not a language corpus or productive grammar.
const forward={'fixture alpha':'code zeta', 'fixture beta':'code delta', 'fixture gamma':'coded gamma'};
const reverse={'code zeta':'fixture alpha','code delta':'fixture beta','coded gamma':'fixture gamma'};
const policy:CheckedTextPolicy={maxTextUnits:100,maxContextEntries:0,maxContextUnits:0,maxResultUnits:3000,maxActive:1,operationMs:1000,minConfidence:.9};
const auth={allowed:true,moderationEnabled:true,rewriteEnabled:true};
const findings=(risk?:string)=>JSON.stringify({preservesMeaning:true,findings:['profanity','threats','harassment','bullying'].map(category=>({category,detected:category===risk,severity:'low',confidence:.99}))});
const setup=(ports:Partial<CheckedTextPorts>={},limits:Partial<CheckedTextPolicy>={})=>{
 const classify=vi.fn<NonNullable<CheckedTextPorts['classify']>>(async()=>findings());
 const authorize=vi.fn<CheckedTextPorts['authorize']>(async()=>auth);
 return {controller:createCheckedTextController({...policy,...limits},{authorize,classify,...ports}),classify,authorize};
};
const input=(text:string)=>({text,context:[]});
describe('explicit exact complete-utterance reciprocal proof',()=>{
 it('admits only exact full phrase mappings; original and final clear checks remain mandatory',async()=>{
  const f={...forward},r={...reverse},table=createReciprocalUtteranceTable(f,r);
  expect(table.version).toBe('reciprocal-utterances/1');
  expect(table.summary).toEqual({forwardEntries:3,reverseEntries:3,reciprocalEntries:3,supportedEntries:3});
  expect(Object.isFrozen(table)).toBe(true);expect(Object.isFrozen(table.summary)).toBe(true);
  expect(JSON.stringify(table)).not.toMatch(/fixture|zeta|delta/);
  f['fixture alpha']='changed';r['code zeta']='changed';
  const {controller,classify,authorize}=setup();
  expect(await controller.checkRoundTrip(input('fixture alpha'),table)).toEqual({status:'approved',text:'fixture alpha',rewritten:false,checks:2});
  expect(classify.mock.calls.map(([q])=>q.stage)).toEqual(['original','recheck']);
  expect(classify.mock.calls.map(([q])=>JSON.parse(q.payload).text)).toEqual(['fixture alpha','fixture alpha']);
  expect(authorize).toHaveBeenCalledTimes(4);
 });
 it('does not compose/reorder phrases or admit partial, case-folded, unreviewed or padded input',async()=>{
  const table=createReciprocalUtteranceTable(forward,reverse),{controller,classify}=setup();
  for(const text of ['fixture','alpha fixture','fixture alpha fixture beta','Fixture alpha','fixture alpha!',' fixture alpha','fixture  alpha','fixture alpha\n','fixture unknown']){
   expect(await controller.checkRoundTrip(input(text),table)).toEqual({status:'blocked',reason:'uncertain'});
  }
  expect(classify).not.toHaveBeenCalled();
  expect(await controller.checkRoundTrip(input('fixture alpha'),{version:table.version,summary:table.summary})).toEqual({status:'blocked',reason:'invalid-input'});
 });
 it('rejects ambiguous, missing, unsupported and oversized reciprocal entries before moderation',async()=>{
  const f={'fixture alpha':'code zeta','fixture beta':'code zeta','fixture gamma':'code delta','fixture no-inverse':'code missing',' spaced':'bad'};
  const r={'code zeta':'fixture alpha','code delta':'fixture gamma','code extra':'fixture gamma',bad:' spaced'};
  const table=createReciprocalUtteranceTable(f,r);expect(table.summary.supportedEntries).toBe(0);
  const {controller,classify}=setup();
  expect(await controller.checkRoundTrip(input('fixture alpha'),table)).toEqual({status:'blocked',reason:'uncertain'});
  expect(classify).not.toHaveBeenCalled();
  for(const invalid of [null,[],{a:3},{a:'x'.repeat(129)},{a:'\ud800'},{a:'\u0000'},Object.defineProperty({},'a',{enumerable:true,get(){throw Error('accessor');}})])
   expect(()=>createReciprocalUtteranceTable(invalid,reverse)).toThrow('Invalid reciprocal utterance table');
  const long=createReciprocalUtteranceTable({'short phrase':'a'.repeat(80)},{['a'.repeat(80)]:'short phrase'});
  const limited=setup({}, {maxTextUnits:20});
  expect(await limited.controller.checkRoundTrip(input('short phrase'),long)).toEqual({status:'blocked',reason:'uncertain'});
  expect(limited.classify).not.toHaveBeenCalled();
 });
 it('keeps original unsafe, final unsafe, stale authority and duplicate response rejection',async()=>{
  const table=createReciprocalUtteranceTable(forward,reverse);
  const bad=vi.fn<NonNullable<CheckedTextPorts['classify']>>(async()=>findings('threats'));
  expect(await setup({classify:bad}).controller.checkRoundTrip(input('fixture alpha'),table)).toEqual({status:'blocked',reason:'unsafe'});
  expect(bad).toHaveBeenCalledTimes(1);
  const final=vi.fn<NonNullable<CheckedTextPorts['classify']>>().mockResolvedValueOnce(findings()).mockResolvedValueOnce(findings('harassment'));
  expect(await setup({classify:final}).controller.checkRoundTrip(input('fixture alpha'),table)).toEqual({status:'blocked',reason:'unsafe'});
  const duplicate=findings().replace('"preservesMeaning":true','"preservesMeaning":false,"preservesMeaning":true');
  const finalDuplicate=vi.fn<NonNullable<CheckedTextPorts['classify']>>().mockResolvedValueOnce(findings()).mockResolvedValueOnce(duplicate);
  expect(await setup({classify:finalDuplicate}).controller.checkRoundTrip(input('fixture alpha'),table)).toEqual({status:'blocked',reason:'invalid-response'});
  const authorize=vi.fn<CheckedTextPorts['authorize']>().mockResolvedValueOnce(auth).mockResolvedValueOnce(auth).mockResolvedValueOnce(auth).mockResolvedValueOnce({...auth,allowed:false});
  expect(await setup({authorize}).controller.checkRoundTrip(input('fixture alpha'),table)).toEqual({status:'blocked',reason:'not-authorized'});
 });
 it('only permits an existing checked faithful rewrite between exact reviewed utterances',async()=>{
  const table=createReciprocalUtteranceTable(forward,reverse);
  const classify=vi.fn<NonNullable<CheckedTextPorts['classify']>>().mockResolvedValueOnce(findings('profanity')).mockResolvedValueOnce(findings()).mockResolvedValueOnce(findings());
  const rewrite=vi.fn<NonNullable<CheckedTextPorts['rewrite']>>(async()=>JSON.stringify({text:'fixture beta'}));
  expect(await setup({classify,rewrite}).controller.checkRoundTrip(input('fixture alpha'),table)).toEqual({status:'approved',text:'fixture beta',rewritten:true,checks:3});
  expect(rewrite).toHaveBeenCalledOnce();
  const unknown=setup({classify,rewrite});
  classify.mockClear();rewrite.mockClear();
  expect(await unknown.controller.checkRoundTrip(input('unreviewed utterance'),table)).toEqual({status:'blocked',reason:'uncertain'});
  expect(classify).not.toHaveBeenCalled();expect(rewrite).not.toHaveBeenCalled();
  const wrong=vi.fn<NonNullable<CheckedTextPorts['classify']>>().mockResolvedValueOnce(findings('profanity')).mockResolvedValueOnce(findings());
  expect(await setup({classify:wrong,rewrite:async()=>JSON.stringify({text:'unreviewed output'})}).controller.checkRoundTrip(input('fixture alpha'),table)).toEqual({status:'blocked',reason:'uncertain'});
 });
 it('preserves the existing reciprocal lexical path as lexical-only',async()=>{
  const lexicon=createReciprocalLexicon({fixture:'token-a',alpha:'token-b'},{'token-a':'fixture','token-b':'alpha'});
  expect(await setup().controller.checkRoundTrip(input('fixture alpha'),lexicon)).toEqual({status:'approved',text:'fixture alpha',rewritten:false,checks:2});
  const phraseLexicon=createReciprocalLexicon(forward,reverse);
  expect(await setup().controller.checkRoundTrip(input('fixture alpha'),phraseLexicon)).toEqual({status:'blocked',reason:'uncertain'});
 });
});
