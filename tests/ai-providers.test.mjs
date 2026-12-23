import test from 'node:test';
import assert from 'node:assert/strict';
import {compactDecrypt,generateKeyPair} from 'jose';
import {protectKey,aiOptions} from '../src/utils/aiProviders.js';

test('provider form protects the key and binds it to the selected provider and revision',async()=>{
  assert.deepEqual(aiOptions.map(x=>x.value),['OPENAI','XAI','GEMINI']);
  const {publicKey,privateKey}=await generateKeyPair('RSA-OAEP-256');
  const spki=Buffer.from(await crypto.subtle.exportKey('spki',publicKey)).toString('base64');
  const encrypted=await protectKey(spki,'XAI','revision',true,'fake-test-key');
  assert.ok(!encrypted.includes('fake-test-key'));
  const result=await compactDecrypt(encrypted,privateKey);
  assert.equal(new TextDecoder().decode(result.plaintext),'XAI|revision|true|fake-test-key');
});
