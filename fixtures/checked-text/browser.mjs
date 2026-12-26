import {createServer} from 'node:http';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright-core';
const bundle=await build({stdin:{contents:"export * from '@plasius/ai-moderation/checked-text';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'browser',target:'es2022'}),entry=bundle.outputFiles[0].contents;
const server=createServer((request,response)=>{response.setHeader('Cache-Control','no-store');response.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; connect-src 'self'; object-src 'none'");if(request.url==='/entry.mjs'){response.setHeader('Content-Type','text/javascript');response.end(entry);}else if(request.url==='/'){response.setHeader('Content-Type','text/html');response.end('<!doctype html><title>Owned checked-text fixture</title>');}else response.writeHead(404).end();});
server.maxConnections=8;server.requestTimeout=5000;server.headersTimeout=5000;
await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
const engine=process.env.BROWSER_ENGINE==='webkit'?webkit:chromium;let browser;
try{
 browser=await engine.launch({headless:true,...(engine===chromium?{executablePath:process.env.CHROMIUM??(process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':'/usr/bin/chromium')}:{})});
 const context=await browser.newContext(),page=await context.newPage();let external=0,errors=0;page.on('request',r=>{if(new URL(r.url()).hostname!=='127.0.0.1')external++;});page.on('pageerror',()=>errors++);await page.goto(`http://127.0.0.1:${server.address().port}/`);
 const checks=await page.evaluate(async()=>{
  const api=await import('/entry.mjs'),checks=[],check=(condition,name)=>{if(!condition)throw Error(name);checks.push(name);};
  const p={maxTextUnits:128,maxContextEntries:2,maxContextUnits:256,maxResultUnits:2048,maxActive:1,operationMs:1000,minConfidence:0.9},auth={allowed:true,moderationEnabled:true,rewriteEnabled:true},input={text:'Morning 👋',context:[]};
  const classify=risk=>JSON.stringify({preservesMeaning:true,findings:['profanity','threats','harassment','bullying'].map(category=>({category,detected:category===risk,severity:'low',confidence:1}))});
  const create=(ports={},policy={})=>api.createCheckedTextController({...p,...policy},{authorize:async()=>auth,classify:async()=>classify(),...ports});
  const safe=await create().check(input);check(safe.status==='approved'&&safe.text===input.text&&Object.isFrozen(safe),'complete Unicode clear speech');
  let n=0;const rewrite=await create({classify:async()=>classify(++n===1?'profanity':undefined),rewrite:async()=>JSON.stringify({text:'Oh bother'})}).check(input);check(rewrite.status==='approved'&&rewrite.rewritten&&n===2,'one rewrite with independent recheck');
  check((await create({classify:async()=>classify('bullying')}).check(input)).status==='blocked','bullying blocks');
  check((await create({classify:async()=>'{}'}).check(input)).status==='blocked','incomplete checker blocks');
  check((await create({authorize:async()=>({...auth,moderationEnabled:false})}).check(input)).status==='blocked','disabled checker blocks');
  let calls=0;check((await create({authorize:async()=>({...auth,allowed:++calls===1})}).check(input)).status==='blocked'&&calls===2,'fresh final authorization');
  let authorizations=0,models=0;const revoked=await create({authorize:async()=>({...auth,rewriteEnabled:++authorizations!==4}),classify:async()=>classify(++models===1?'profanity':undefined),rewrite:async()=>JSON.stringify({text:'Clean'})}).check(input);check(revoked.reason==='disabled'&&authorizations===4,'rewrite permission stays current through final approval');
  let finish;const bounded=create({classify:async()=>new Promise(resolve=>finish=resolve)},{operationMs:10});check((await bounded.check(input)).reason==='timeout'&&bounded.activeCount()===1,'timeout retains physical capacity');check((await bounded.check(input)).reason==='capacity','noncooperative work cannot accumulate');finish(classify());await new Promise(resolve=>setTimeout(resolve,0));check(bounded.activeCount()===0,'late settlement drains permit');bounded.dispose();check((await bounded.check(input)).reason==='disposed','disposal permanent');
  const stop=new AbortController();stop.abort();check((await create().check(input,stop.signal)).reason==='aborted','native abort signal');
  const failed=await create({classify:async()=>{throw Error('producer detail');}}).check(input);check(failed.status==='blocked'&&!JSON.stringify(failed).includes('producer detail'),'producer error remains private');
  return checks;
 });
 if(external||errors)throw Error('External request or unhandled browser error.');console.log(JSON.stringify({browser:engine===webkit?'WebKit':'Chromium',checks,passed:checks.length,bundleBytes:entry.length,externalRequests:external,unhandledErrors:errors,syntheticModelPorts:true,realClassifierAccuracyQualified:false,fixtureOnly:true}));await context.close();
}finally{await browser?.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
