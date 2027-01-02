import { describe, expect, it } from 'vitest';
import { createCheckedTextController, type CheckedTextPolicy, type CheckedTextPorts } from '../src/checked-text.js';

const policy: CheckedTextPolicy = { maxTextUnits: 200, maxContextEntries: 3, maxContextUnits: 300, maxResultUnits: 3000, maxActive: 1, operationMs: 1000, minConfidence: 0.8 };
const authorized = { allowed: true, moderationEnabled: true, rewriteEnabled: true };
const categories = ['profanity', 'threats', 'harassment', 'bullying'];
const result = (category?: string, severity = 'low', preservesMeaning = true) => JSON.stringify({ preservesMeaning, findings: categories.map(c => ({ category: c, detected: c === category, severity: c === category ? severity : 'low', confidence: 0.99 })) });
const input = { text: 'Good morning', context: ['A friendly greeting'] };
function setup(extra: Partial<CheckedTextPorts> = {}, limits: Partial<CheckedTextPolicy> = {}) {
  const requests: unknown[] = [];
  const ports: CheckedTextPorts = { authorize: async () => authorized, classify: async request => { requests.push(request); return result(); }, ...extra };
  return { controller: createCheckedTextController({ ...policy, ...limits }, ports), requests };
}
const pause = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

describe('mandatory checked text', () => {
  it('approves complete clear findings with immutable output and quoted versioned payload', async () => {
    const { controller, requests } = setup();
    const output = await controller.check(input);
    expect(output).toEqual({ status: 'approved', text: input.text, rewritten: false, checks: 1 });
    expect(Object.isFrozen(output)).toBe(true);
    expect(requests[0]).toMatchObject({ stage: 'original', promptVersion: 'checked-text/1' });
    expect(JSON.parse((requests[0] as { payload: string }).payload)).toEqual({ text: input.text, context: input.context, original: input.text });
    expect(controller.activeCount()).toBe(0);
  });
  it('rewrites mild profanity once then independently verifies meaning and safety', async () => {
    let checks = 0; let rewrites = 0;
    const { controller } = setup({ classify: async () => ++checks === 1 ? result('profanity', 'medium') : result(), rewrite: async request => { rewrites++; expect(request.stage).toBe('rewrite'); return JSON.stringify({ text: 'Oh bother' }); } });
    expect(await controller.check(input)).toEqual({ status: 'approved', text: 'Oh bother', rewritten: true, checks: 2 });
    expect([checks, rewrites]).toEqual([2, 1]);
  });
  for (const category of ['threats', 'harassment', 'bullying']) it(`blocks ${category} without rewriting`, async () => {
    let rewrites = 0;
    const { controller } = setup({ classify: async () => result(category), rewrite: async () => { rewrites++; return '{}'; } });
    expect(await controller.check(input)).toEqual({ status: 'blocked', reason: 'unsafe' }); expect(rewrites).toBe(0);
  });
  for (const severity of ['high', 'critical']) it(`blocks ${severity} profanity`, async () => {
    expect(await setup({ classify: async () => result('profanity', severity) }).controller.check(input)).toMatchObject({ status: 'blocked', reason: 'unsafe' });
  });
  it('blocks unsafe or changed-meaning rewrites without a second rewrite', async () => {
    for (const second of [result('profanity'), result('threats'), result(undefined, 'low', false)]) {
      let calls = 0;
      const { controller } = setup({ classify: async () => ++calls === 1 ? result('profanity') : second, rewrite: async () => JSON.stringify({ text: 'Replacement' }) });
      expect((await controller.check(input)).status).toBe('blocked'); expect(calls).toBe(2);
    }
  });
  it('requires fresh enabled authorization before every stage and approval', async () => {
    for (const disabledAt of [1, 2, 3, 4]) {
      let calls = 0;
      const { controller } = setup({ authorize: async () => ++calls === disabledAt ? { ...authorized, allowed: false } : authorized, classify: async () => result('profanity'), rewrite: async () => JSON.stringify({ text: 'Replacement' }) });
      expect((await controller.check(input)).status).toBe('blocked');
    }
    for (const auth of [{ ...authorized, moderationEnabled: false }, { ...authorized, rewriteEnabled: false }, {}, null]) {
      expect((await setup({ authorize: async () => auth, classify: async () => result('profanity') }).controller.check(input)).status).toBe('blocked');
    }
  });
  it('blocks missing ports and producer failure without echoing speech or error', async () => {
    for (const ports of [{ classify: undefined }, { classify: async () => { throw new Error('private secret'); } }, { authorize: async () => { throw new Error('private secret'); } }, { classify: async () => result('profanity') }]) {
      const output = await setup(ports).controller.check(input);
      expect(output.status).toBe('blocked'); expect(JSON.stringify(output)).not.toMatch(/private|Good morning/);
    }
  });
  it('rejects incomplete, contradictory, duplicate, extra, low-confidence or malformed model JSON', async () => {
    const valid = JSON.parse(result());
    const cases: unknown[] = [null, {}, '', 'not json', '[]', '{}', result().repeat(20), JSON.stringify({ ...valid, extra: true }), JSON.stringify({ ...valid, preservesMeaning: 'true' }), JSON.stringify({ ...valid, findings: valid.findings.slice(1) }), JSON.stringify({ ...valid, findings: [valid.findings[0], ...valid.findings.slice(0, 3)] })];
    for (const patch of [{ confidence: 0.7 }, { confidence: '0.99' }, { confidence: 2 }, { severity: 'unknown' }, { severity: 'critical' }, { detected: 'false' }, { category: 'other' }, { extra: true }]) cases.push(JSON.stringify({ ...valid, findings: [{ ...valid.findings[0], ...patch }, ...valid.findings.slice(1)] }));
    for (const value of cases) expect((await setup({ classify: async () => value }).controller.check(input)).status).toBe('blocked');
  });
  it('rejects duplicate decoded classification members rather than approving the final conflicting finding', async () => {
    const clear = result();
    const duplicates = [
      clear.replace('"category":"threats","detected":false','"category":"threats","detected":true,"detected":false'),
      clear.replace('"category":"threats","detected":false',String.raw`"category":"threats","detect\u0065d":true,"detected":false`),
      clear.replace('"preservesMeaning":true','"preservesMeaning":false,"preservesMeaning":true'),
      clear.replace('"category":"threats"','"category":"bullying","category":"threats"'),
      clear.replace('"confidence":0.99','"confidence":0.1,"confidence":0.99'),
      clear.replace('"severity":"low"','"severity":"critical","severity":"low"'),
    ];
    for(const raw of duplicates) {
      let rewrites=0;
      expect(await setup({classify:async()=>raw,rewrite:async()=>{rewrites++;return '{}';}}).controller.check(input)).toEqual({status:'blocked',reason:'invalid-response'});
      expect(rewrites).toBe(0);
    }
    const validEscaped=clear.replace('"detected"',String.raw`"detect\u0065d"`);
    expect(await setup({classify:async()=>validEscaped}).controller.check(input)).toMatchObject({status:'approved',checks:1});
  });
  it('rejects ambiguous rewrite text before rechecking or returning it', async () => {
    for(const raw of ['{"text":"first","text":"replacement"}',String.raw`{"text":"first","t\u0065xt":"replacement"}`]){
      let calls=0;
      const {controller}=setup({classify:async()=>++calls===1?result('profanity'):result(),rewrite:async()=>raw});
      expect(await controller.check(input)).toEqual({status:'blocked',reason:'invalid-response'});
      expect(calls).toBe(1);
    }
    let checks=0;
    const quoted='A string containing "text": and { braces }';
    expect(await setup({classify:async()=>++checks===1?result('profanity'):result(),rewrite:async()=>JSON.stringify({text:quoted})}).controller.check(input)).toEqual({status:'approved',text:quoted,rewritten:true,checks:2});
  });
  it('bounds rewrite JSON and text', async () => {
    for (const value of ['{}', '[]', 'not json', JSON.stringify({ text: '' }), JSON.stringify({ text: 'a'.repeat(201) }), JSON.stringify({ text: 'Fine', extra: 1 }), JSON.stringify({ text: '\u0000' })]) {
      expect((await setup({ classify: async () => result('profanity'), rewrite: async () => value }).controller.check(input)).status).toBe('blocked');
    }
  });
  it('captures bounded own data without evaluating accessors or accepting exotic shapes', async () => {
    let reads = 0; const accessor = Object.defineProperty({}, 'text', { enumerable: true, get() { reads++; return 'Secret'; } });
    const invalid: unknown[] = [null, {}, accessor, { ...input, extra: 1 }, { ...input, text: '' }, { ...input, text: 'a'.repeat(201) }, { ...input, text: '\u0000' }, { ...input, text: '\ud800' }, { ...input, context: Array(2) }, { ...input, context: ['a'.repeat(301)] }, { ...input, context: ['a', 'b', 'c', 'd'] }, Object.create(input), { ...input, context: [1] }];
    for (const value of invalid) expect(await setup().controller.check(value)).toEqual({ status: 'blocked', reason: 'invalid-input' });
    expect(reads).toBe(0);
    expect((await setup().controller.check({ text: '你好 👋\nGood day', context: [] })).status).toBe('approved');
  });
  it('rejects malformed policies with a fixed error', () => {
    for (const patch of [{ maxActive: 0 }, { maxTextUnits: 5000 }, { maxContextEntries: 17 }, { maxContextUnits: -1 }, { maxResultUnits: 63 }, { operationMs: NaN }, { minConfidence: 0.4 }, { maxActive: 1.5 }]) expect(() => setup({}, patch)).toThrow('Invalid checked-text configuration');
  });
  it('returns timeout promptly and retains capacity until uncooperative work settles', async () => {
    let settle!: (value: unknown) => void;
    const { controller } = setup({ classify: async () => new Promise(resolve => { settle = resolve; }) }, { operationMs: 15 });
    const first = controller.check(input); await pause(1);
    expect(await controller.check(input)).toEqual({ status: 'blocked', reason: 'capacity' });
    expect(await first).toEqual({ status: 'blocked', reason: 'timeout' }); expect(controller.activeCount()).toBe(1);
    settle(result()); await pause(1); expect(controller.activeCount()).toBe(0);
  });
  it('observes late rejection after abort and prevents late approval', async () => {
    let reject!: (value: unknown) => void; const abort = new AbortController();
    const { controller } = setup({ classify: async () => new Promise((_r, fail) => { reject = fail; }) });
    const pending = controller.check(input, abort.signal); await pause(1); abort.abort();
    expect(await pending).toEqual({ status: 'blocked', reason: 'aborted' }); expect(controller.activeCount()).toBe(1);
    reject(new Error('private')); await pause(1); expect(controller.activeCount()).toBe(0);
    const pre = new AbortController(); pre.abort(); expect(await controller.check(input, pre.signal)).toMatchObject({ reason: 'aborted' });
  });
  it('disposes current work permanently and signals the trusted port', async () => {
    let settle!: (value: unknown) => void; let signal!: AbortSignal;
    const { controller } = setup({ classify: async (_request, context) => { signal = context.signal; return new Promise(resolve => { settle = resolve; }); } });
    const pending = controller.check(input); await pause(1); controller.dispose(); controller.dispose();
    expect(signal.aborted).toBe(true); expect(await pending).toMatchObject({ reason: 'disposed' });
    expect(await controller.check(input)).toMatchObject({ reason: 'disposed' }); settle(result()); await pause(1); expect(controller.activeCount()).toBe(0);
  });
  it('fails closed for nonfinite, throwing or backward clocks and elapsed deadlines', async () => {
    for (const now of [() => NaN, () => { throw new Error('secret'); }, (() => { let n = 2; return () => n--; })(), (() => { let n = 0; return () => n += 2000; })()]) {
      expect((await setup({ now }).controller.check(input)).status).toBe('blocked');
    }
  });
  it('captures text/context and port references before async work', async () => {
    let resolveAuth!: (value: unknown) => void;
    const mutable = { text: 'Original', context: ['First context'] };
    let authCalls = 0; let captured = '';
    const ports: CheckedTextPorts = { authorize: async () => ++authCalls === 1 ? new Promise(resolve => { resolveAuth = resolve; }) : authorized, classify: async request => { captured = request.payload; return result(); } };
    const controller = createCheckedTextController(policy, ports);
    const pending = controller.check(mutable); await pause(1);
    mutable.text = 'Mutated'; mutable.context[0] = 'Changed'; resolveAuth(authorized);
    expect(await pending).toMatchObject({ status: 'approved', text: 'Original' });
    expect(JSON.parse(captured).context).toEqual(['First context']);
  });
  it('requires fresh authority after safe original and after safe rewrite', async () => {
    for (const rewritten of [false, true]) {
      let authCalls = 0; let models = 0;
      const lastAuth = rewritten ? 4 : 2;
      const { controller } = setup({ authorize: async () => ++authCalls === lastAuth ? { ...authorized, moderationEnabled: false } : authorized, classify: async () => ++models === 1 && rewritten ? result('profanity') : result(), rewrite: async () => JSON.stringify({ text: 'Clean' }) });
      expect(await controller.check(input)).toEqual({ status: 'blocked', reason: 'disabled' });
      expect(authCalls).toBe(lastAuth);
    }
  });
  it('times out an unavailable authorization without starting a model', async () => {
    let finish!: (value: unknown) => void; let models = 0;
    const { controller } = setup({ authorize: async () => new Promise(resolve => { finish = resolve; }), classify: async () => { models++; return result(); } }, { operationMs: 10 });
    expect(await controller.check(input)).toMatchObject({ reason: 'timeout' });
    expect(models).toBe(0); expect(controller.activeCount()).toBe(1); finish(authorized); await pause(1); expect(models).toBe(0); expect(controller.activeCount()).toBe(0);
  });
  it('rejects invalid callbacks without evaluating callback accessors', () => {
    let reads = 0;
    const getter = Object.defineProperty({}, 'authorize', { get() { reads++; return async () => authorized; } });
    for (const ports of [getter, {}, { authorize: 1 }, { authorize: async () => authorized, classify: 1 }, { authorize: async () => authorized, rewrite: 1 }, { authorize: async () => authorized, now: 1 }]) expect(() => createCheckedTextController(policy, ports as CheckedTextPorts)).toThrow('Invalid checked-text configuration');
    expect(reads).toBe(0);
  });
  it('contains asynchronous clock rejection and never approves it', async () => {
    const { controller } = setup({ now: (() => Promise.reject(new Error('private clock'))) as unknown as () => number });
    expect(await controller.check(input)).toEqual({ status: 'blocked', reason: 'clock' }); await pause(1);
  });

  it('revokes rewrite permission during rewriting and independent checking', async () => {
    for (const revokedAt of [3, 4]) {
      let authorizations = 0; let classifications = 0;
      const { controller } = setup({ authorize: async () => ({ ...authorized, rewriteEnabled: ++authorizations !== revokedAt }), classify: async () => ++classifications === 1 ? result('profanity') : result(), rewrite: async () => JSON.stringify({ text: 'Clean replacement' }) });
      expect(await controller.check(input)).toEqual({ status: 'blocked', reason: 'disabled' });
      expect(authorizations).toBe(revokedAt);
    }
  });

});
