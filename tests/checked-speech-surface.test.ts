import {describe,expect,it,vi} from 'vitest';
import {createCheckedTextController,createReciprocalUtteranceTable,createReciprocalLexicon,createReviewedSpeechSurfaceTable,type CheckedTextPolicy,type CheckedTextPorts} from '../src/checked-text.js';
const f={'fixture alpha':'code zeta','fixture beta':'code delta'},r={'code zeta':'fixture alpha','code delta':'fixture beta'};
const policy:CheckedTextPolicy={maxTextUnits:100,maxContextEntries:0,maxContextUnits:0,maxResultUnits:3000,maxActive:1,operationMs:1000,minConfidence:.9};
const auth={allowed:true,moderationEnabled:true,rewriteEnabled:true};
const findings=(risk?:string)=>JSON.stringify({preservesMeaning:true,findings:['profanity','threats','harassment','bullying'].map(category=>({category,detected:category===risk,severity:'low',confidence:.99}))});
const setup=(ports:Partial<CheckedTextPorts>={},limits:Partial<CheckedTextPolicy>={})=>{
 const classify=vi.fn<NonNullable<CheckedTextPorts['classify']>>(async()=>findings());
 const authorize=vi.fn<CheckedTextPorts['authorize']>(async()=>auth);
 return {controller:createCheckedTextController({...policy,...limits},{authorize,classify,...ports}),classify,authorize};
};
const input=(text:string)=>({text,context:[]});
const canonical=createReciprocalUtteranceTable(f,r);
const reviewed=()=>createReviewedSpeechSurfaceTable(canonical,{'Fixture alpha.':'fixture alpha','fixture beta.':'fixture beta'});
describe('explicit reviewed speech surface',()=>{
 it('admits only captured exact spelling surfaces, checks bytes before mapping, then independently checks canonical restoration',async()=>{
  const alias={'Fixture alpha.':'fixture alpha','fixture beta.':'fixture beta'};
  const table=createReviewedSpeechSurfaceTable(canonical,alias); alias['Fixture alpha.']='fixture beta';
  expect(table.version).toBe('reviewed-speech-surfaces/1');expect(table.reviewedAliases).toBe(2);expect(Object.isFrozen(table)).toBe(true);
  expect(JSON.stringify(table)).not.toMatch(/fixture|zeta|delta/);
  const {controller,classify,authorize}=setup();
  expect(await controller.checkRoundTrip(input('Fixture alpha.'),table)).toEqual({status:'approved',text:'fixture alpha',rewritten:false,checks:2});
  expect(classify.mock.calls.map(([q])=>[q.stage,JSON.parse(q.payload).text,JSON.parse(q.payload).original])).toEqual([['original','Fixture alpha.','Fixture alpha.'],['recheck','fixture alpha','Fixture alpha.']]);
  expect(authorize).toHaveBeenCalledTimes(4);
  expect(await controller.checkRoundTrip(input('fixture beta.'),table)).toEqual({status:'approved',text:'fixture beta',rewritten:false,checks:2});
  const titled=createReviewedSpeechSurfaceTable(canonical,{'Fixture beta':'fixture beta'});
  expect(await controller.checkRoundTrip(input('Fixture beta'),titled)).toEqual({status:'approved',text:'fixture beta',rewritten:false,checks:2});
 });
 it('allows an individually reviewed canonical spelling beside its explicit presentation variants without changing policy paths',async()=>{
  const variants=['fixture alpha','Fixture alpha','fixture alpha.','Fixture alpha.'];
  const table=createReviewedSpeechSurfaceTable(canonical,Object.fromEntries(variants.map(surface=>[surface,'fixture alpha'])));
  expect(table.reviewedAliases).toBe(4);
  const {controller,classify,authorize}=setup();
  for(const surface of variants){
   classify.mockClear();authorize.mockClear();
   expect(await controller.checkRoundTrip(input(surface),table)).toEqual({status:'approved',text:'fixture alpha',rewritten:false,checks:2});
   expect(classify.mock.calls.map(([q])=>[q.stage,JSON.parse(q.payload).text,JSON.parse(q.payload).original])).toEqual([['original',surface,surface],['recheck','fixture alpha',surface]]);
   expect(authorize).toHaveBeenCalledTimes(4);
  }
  expect(await controller.checkRoundTrip(input('fixture beta'),table)).toEqual({status:'blocked',reason:'uncertain'});
  expect(()=>createReviewedSpeechSurfaceTable(canonical,{'fixture alpha':'fixture beta'})).toThrow('Invalid reviewed speech surface table');
  expect(()=>createReviewedSpeechSurfaceTable(createReciprocalUtteranceTable({'fixture alpha':'code','fixture beta':'code'},{code:'fixture alpha'}),{'fixture alpha':'fixture alpha'})).toThrow('Invalid reviewed speech surface table');
  const selfOnly=createReviewedSpeechSurfaceTable(canonical,{'fixture alpha':'fixture alpha'});
  expect(await setup({classify:async()=>findings('profanity')}).controller.checkRoundTrip(input('fixture alpha'),selfOnly)).toEqual({status:'blocked',reason:'unsafe'});
  const final=vi.fn<NonNullable<CheckedTextPorts['classify']>>().mockResolvedValueOnce(findings()).mockResolvedValueOnce(findings('threats'));
  expect(await setup({classify:final}).controller.checkRoundTrip(input('fixture alpha'),selfOnly)).toEqual({status:'blocked',reason:'unsafe'});
 });
 it('allows separately reviewed exact whole-phrase title spelling without inferring any capitalization',async()=>{
  const table=createReviewedSpeechSurfaceTable(canonical,{'Fixture Alpha':'fixture alpha','Fixture Alpha.':'fixture alpha'});
  const {controller,classify}=setup();
  for(const surface of ['Fixture Alpha','Fixture Alpha.']){
   classify.mockClear();
   expect(await controller.checkRoundTrip(input(surface),table)).toEqual({status:'approved',text:'fixture alpha',rewritten:false,checks:2});
   expect(classify.mock.calls.map(([q])=>[q.stage,JSON.parse(q.payload).text,JSON.parse(q.payload).original])).toEqual([['original',surface,surface],['recheck','fixture alpha',surface]]);
  }
  for(const surface of ['fixture alpha','Fixture alpha','Fixture alpha.','fixture Alpha','FIXTURE ALPHA','Fixture Alpha?','Fixture Alpha!','No Fixture Alpha','Fixture Alpha Fixture Beta','Fixture Beta'])
   expect(await controller.checkRoundTrip(input(surface),table)).toEqual({status:'blocked',reason:'uncertain'});
  for(const alias of [{'FIXTURE ALPHA':'fixture alpha'},{'fixture Alpha':'fixture alpha'},{'Fixture ALPHA':'fixture alpha'},{'Fixture Alpha?':'fixture alpha'},{'Fixture Alpha!':'fixture alpha'},{'Fixture Alpha':'fixture beta'},{'Fixture Unknown':'fixture alpha'}])
   expect(()=>createReviewedSpeechSurfaceTable(canonical,alias)).toThrow('Invalid reviewed speech surface table');
  const initials=createReciprocalUtteranceTable({'a b':'code'},{code:'a b'});
  expect(()=>createReviewedSpeechSurfaceTable(initials,{'A B':'a b'})).toThrow('Invalid reviewed speech surface table');
  expect(()=>createReviewedSpeechSurfaceTable(initials,{'A B.':'a b'})).toThrow('Invalid reviewed speech surface table');
  const collided=createReciprocalUtteranceTable({'fixture alpha':'code a','Fixture Alpha':'code b'},{'code a':'fixture alpha','code b':'Fixture Alpha'});
  expect(()=>createReviewedSpeechSurfaceTable(collided,{'Fixture Alpha':'fixture alpha'})).toThrow('Invalid reviewed speech surface table');
  const unpaired=createReciprocalUtteranceTable({'fixture alpha':'code a','Fixture Alpha':'unpaired'},{'code a':'fixture alpha'});
  expect(()=>createReviewedSpeechSurfaceTable(unpaired,{'Fixture Alpha':'fixture alpha'})).toThrow('Invalid reviewed speech surface table');
  const reverseCollision=createReciprocalUtteranceTable({'fixture alpha':'code a'},{'code a':'fixture alpha','other code':'Fixture Alpha'});
  expect(()=>createReviewedSpeechSurfaceTable(reverseCollision,{'Fixture Alpha':'fixture alpha'})).toThrow('Invalid reviewed speech surface table');
  const original=vi.fn<NonNullable<CheckedTextPorts['classify']>>(async()=>findings('profanity'));
  expect(await setup({classify:original}).controller.checkRoundTrip(input('Fixture Alpha'),table)).toEqual({status:'blocked',reason:'unsafe'});
  const final=vi.fn<NonNullable<CheckedTextPorts['classify']>>().mockResolvedValueOnce(findings()).mockResolvedValueOnce(findings('threats'));
  expect(await setup({classify:final}).controller.checkRoundTrip(input('Fixture Alpha'),table)).toEqual({status:'blocked',reason:'unsafe'});
 });
 it('refuses unlisted case/period variants, questions, emphasis, compounds, negation, unknown and forged handles',async()=>{
  const table=reviewed(),{controller,classify}=setup();
  for(const phrase of ['fixture alpha','fixture alpha.','Fixture alpha','FIXTURE ALPHA.','Fixture alpha?','Fixture alpha!','No fixture alpha.','Fixture alpha. Fixture beta.',' Fixture alpha.','Fixture alpha. ','Fixture  alpha.','Fixture unknown.','Fixture beta.']){
   expect(await controller.checkRoundTrip(input(phrase),table)).toEqual({status:'blocked',reason:'uncertain'});
  }
  expect(classify).not.toHaveBeenCalled();
  expect(await controller.checkRoundTrip(input('Fixture alpha.'),{...table})).toEqual({status:'blocked',reason:'invalid-input'});
  expect(await controller.checkRoundTrip(input('Fixture alpha.'),canonical)).toEqual({status:'blocked',reason:'uncertain'});
  expect(await controller.checkRoundTrip(input('fixture alpha'),canonical)).toEqual({status:'approved',text:'fixture alpha',rewritten:false,checks:2});
 });
 it('rejects aliases with different content or missing/ambiguous canonical pair; no accessor or normalization',()=>{
  const lex=createReciprocalLexicon({fixture:'code'},{code:'fixture'});
  const ambiguous=createReciprocalUtteranceTable({'fixture alpha':'code','fixture beta':'code'},{code:'fixture alpha'});
  const collision=createReciprocalUtteranceTable({'fixture alpha':'code a','Fixture alpha.':'code b'},{'code a':'fixture alpha','code b':'Fixture alpha.'});
  const unsupportedCollision=createReciprocalUtteranceTable({'fixture alpha':'code a','Fixture alpha.':'unpaired'},{'code a':'fixture alpha'});
  const reverseCollision=createReciprocalUtteranceTable({'fixture alpha':'code a'},{'code a':'fixture alpha','other code':'Fixture alpha.'});
  const bad=[null,[],{}, {'Fixture alpha.':'fixture beta'},{'No fixture alpha.':'fixture alpha'},{'Fixture alpha!':'fixture alpha'},{'Fixture alpha?':'fixture alpha'},{'FIXTURE ALPHA.':'fixture alpha'},{'Fixture missing.':'fixture missing'},{'Fixture alpha.':5},Object.defineProperty({},'Fixture alpha.',{enumerable:true,get(){throw Error('accessor');}})];
  for(const aliases of bad)expect(()=>createReviewedSpeechSurfaceTable(canonical,aliases)).toThrow('Invalid reviewed speech surface table');
  for(const table of [lex,ambiguous,collision,unsupportedCollision,reverseCollision,{...canonical},reviewed()])expect(()=>createReviewedSpeechSurfaceTable(table,{'Fixture alpha.':'fixture alpha'})).toThrow('Invalid reviewed speech surface table');
 });
 it('never maps unsafe original or invokes rewrite; independently rejects unsafe, nonfaithful or revoked final',async()=>{
  const table=reviewed(),rewrite=vi.fn<NonNullable<CheckedTextPorts['rewrite']>>(async()=>JSON.stringify({text:'fixture alpha'}));
  const original=vi.fn<NonNullable<CheckedTextPorts['classify']>>(async()=>findings('profanity'));
  expect(await setup({classify:original,rewrite}).controller.checkRoundTrip(input('Fixture alpha.'),table)).toEqual({status:'blocked',reason:'unsafe'});
  expect(original).toHaveBeenCalledOnce();expect(rewrite).not.toHaveBeenCalled();
  const unsafe=vi.fn<NonNullable<CheckedTextPorts['classify']>>().mockResolvedValueOnce(findings()).mockResolvedValueOnce(findings('threats'));
  expect(await setup({classify:unsafe}).controller.checkRoundTrip(input('Fixture alpha.'),table)).toEqual({status:'blocked',reason:'unsafe'});
  const uncertain=vi.fn<NonNullable<CheckedTextPorts['classify']>>().mockResolvedValueOnce(findings()).mockResolvedValueOnce(findings().replace('"preservesMeaning":true','"preservesMeaning":false'));
  expect(await setup({classify:uncertain}).controller.checkRoundTrip(input('Fixture alpha.'),table)).toEqual({status:'blocked',reason:'uncertain'});
  const authorize=vi.fn<CheckedTextPorts['authorize']>().mockResolvedValueOnce(auth).mockResolvedValueOnce(auth).mockResolvedValueOnce({...auth,allowed:false});
  expect(await setup({authorize}).controller.checkRoundTrip(input('Fixture alpha.'),table)).toEqual({status:'blocked',reason:'not-authorized'});
  const long=createReciprocalUtteranceTable({'short phrase':'a'.repeat(80)},{['a'.repeat(80)]:'short phrase'});
  expect(await setup({},{maxTextUnits:20}).controller.checkRoundTrip(input('Short phrase.'),createReviewedSpeechSurfaceTable(long,{'Short phrase.':'short phrase'}))).toEqual({status:'blocked',reason:'uncertain'});
 });
});
