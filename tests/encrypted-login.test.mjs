import test from 'node:test';
import assert from 'node:assert/strict';
import {compactDecrypt,generateKeyPair,exportSPKI} from 'jose';
import {encryptLogin} from '../src/services/loginEncryption.js';

test('login contains only a challenge-bound RSA-OAEP-256 / A256GCM envelope',async()=>{
  const pair=await generateKeyPair('RSA-OAEP-256',{modulusLength:3072});
  const publicKey=(await exportSPKI(pair.publicKey)).split('\n').slice(1,-1).join('');
  const credentials={username:'demo',password:'ü secret test'};
  const body=await encryptLogin(credentials,{publicKey,nonce:'once'});
  assert.deepEqual(Object.keys(body),['encryptedPayload']);
  const {plaintext,protectedHeader}=await compactDecrypt(body.encryptedPayload,pair.privateKey);
  assert.deepEqual(protectedHeader,{alg:'RSA-OAEP-256',enc:'A256GCM',kid:'once'});
  assert.deepEqual(JSON.parse(new TextDecoder().decode(plaintext)),credentials);
  await assert.rejects(encryptLogin(credentials,{}));
});
