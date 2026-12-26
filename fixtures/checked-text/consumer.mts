import {createCheckedTextController, type CheckedTextPolicy, type CheckedTextPorts, type CheckedTextOutcome, type CheckedTextRequest} from '@plasius/ai-moderation/checked-text';
import common = require('@plasius/ai-moderation/checked-text');
import {resolveAiModerationDecision} from '@plasius/ai-moderation';
const policy:CheckedTextPolicy={maxTextUnits:128,maxContextEntries:2,maxContextUnits:256,maxResultUnits:2048,maxActive:1,operationMs:1000,minConfidence:0.9};
const ports:CheckedTextPorts={authorize:async context=>({allowed:!context.signal.aborted,moderationEnabled:true,rewriteEnabled:false}),classify:async(request:CheckedTextRequest)=>request.payload};
const a=createCheckedTextController(policy,ports),b=common.createCheckedTextController(policy,ports);
const pending:Promise<CheckedTextOutcome>=a.check({text:'Hello',context:[]});void pending;b.dispose();
resolveAiModerationDecision({text:'Hello',channel:'chat',correlationId:'consumer'});
// @ts-expect-error numeric bounds are not text
createCheckedTextController({...policy,maxActive:'many'},ports);
