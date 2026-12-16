import test from 'node:test';
import assert from 'node:assert/strict';
import {randomFillSync} from 'node:crypto';
import {newId} from '../src/utils/format.js';
import {saveSession,clearSession,getSession} from '../src/services/session.js';
import {waitForRotation} from '../src/services/refreshCoordination.js';

const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
test('plain HTTP random UUID fallback uses getRandomValues and RFC 4122 version and variant',()=>{
  const original=Object.getOwnPropertyDescriptor(globalThis,'crypto');
  try{
    Object.defineProperty(globalThis,'crypto',{configurable:true,value:{getRandomValues:randomFillSync}});
    const ids=Array.from({length:500},()=>newId());
    assert.ok(ids.every(id=>uuid.test(id)));assert.equal(new Set(ids).size,ids.length);
  }finally{Object.defineProperty(globalThis,'crypto',original);}
});
test('identifier generation fails closed if no cryptographic random source is available',()=>{
  const original=Object.getOwnPropertyDescriptor(globalThis,'crypto');
  try{Object.defineProperty(globalThis,'crypto',{configurable:true,value:{}});assert.throws(()=>newId(),/Secure random/);}
  finally{Object.defineProperty(globalThis,'crypto',original);}
});
function reset(){const map=new Map();globalThis.localStorage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)};}
const pair=n=>({accessToken:`a${n}`,refreshToken:`r${n}`,expiresIn:900});
test('each rotated pair gets a unique non-secret coordination revision',()=>{reset();const a=saveSession(pair(1),'s');const b=saveSession(pair(2),'s');assert.match(a.revision,uuid);assert.match(b.revision,uuid);assert.notEqual(a.revision,b.revision);assert.equal(getSession().refreshToken,'r2');});
test('follower reads the new pair after another tab rotates',async()=>{reset();const old=saveSession(pair(1),'s');setTimeout(()=>saveSession(pair(2),'s'),30);assert.equal((await waitForRotation(old,1000)).accessToken,'a2');});
test('follower never retries an uncertain generation and stops on logout',async()=>{reset();const old=saveSession(pair(1),'s');await assert.rejects(waitForRotation(old,0),/could not be confirmed/);clearSession('s');await assert.rejects(waitForRotation(old,100),/Session changed/);});
