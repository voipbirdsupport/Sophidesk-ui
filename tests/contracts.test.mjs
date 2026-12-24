import test from 'node:test';
import assert from 'node:assert/strict';
import {can,isAdmin,routeAllowed} from '../src/utils/permissions.js';
import {utcInstant,dubaiInput,activeTicket} from '../src/utils/format.js';
import {PROVIDERS,settingsPayload,providerDefaults} from '../src/utils/providerFields.js';
import {getSession,getStoredSession,saveSession,clearSession,invalidateSession,purgeSession,subscribeSession,SESSION_KEY,REVOKED_KEY} from '../src/services/session.js';
const admin={authorities:['ROLE_SUPER_ADMIN']};
const reader={authorities:['TICKETS:READ','INBOX:READ']};
test('anonymous never accesses protected module',()=>assert.equal(routeAllowed(null,{}),false));
test('read grant is not write grant',()=>{assert.equal(can(reader,'TICKETS:READ'),true);assert.equal(can(reader,'TICKETS:UPDATE'),false);});
test('inbox requires both grants',()=>{assert.equal(routeAllowed({authorities:['INBOX:READ']},{permissions:['INBOX:READ','TICKETS:READ']}),false);assert.equal(routeAllowed(reader,{permissions:['INBOX:READ','TICKETS:READ']}),true);});
test('integration screen requires system administrator',()=>{assert.equal(routeAllowed({authorities:['INTEGRATIONS:READ','INTEGRATIONS:UPDATE']},{admin:true}),false);assert.equal(routeAllowed(admin,{admin:true}),true);});
test('admin authority matches Java backend',()=>{assert.equal(isAdmin(admin),true);assert.equal(can(admin,'TASKS:DELETE'),true);assert.equal(isAdmin({authorities:['SUPER_ADMIN']}),false);});
test('Dubai reminder time round trips as UTC',()=>{assert.equal(utcInstant('2027-01-05T15:00'),'2027-01-05T11:00:00.000Z');assert.equal(dubaiInput('2027-01-05T11:00:00Z'),'2027-01-05T15:00');assert.equal(utcInstant(''),null);});
test('active ticket rules',()=>{assert.equal(activeTicket({status:'OPEN'}),true);assert.equal(activeTicket({status:'IN_PROGRESS'}),true);assert.equal(activeTicket({status:'RESOLVED'}),false);assert.equal(activeTicket({status:'CLOSED'}),false);});
test('provider fields never serialize secrets into public settings',()=>{assert.deepEqual(settingsPayload('WHATSAPP_CLOUD',{phoneNumberId:'123',accessToken:'secret',appSecret:'secret',apiVersion:'v25.0',appId:''}),{phoneNumberId:'123',apiVersion:'v25.0'});assert.equal(Object.keys(PROVIDERS).length,7);});
test('email defaults use secure supported port combinations',()=>{const s=providerDefaults('EMAIL_SMTP_IMAP');assert.equal(s.smtpPort,'587');assert.equal(s.smtpTlsMode,'STARTTLS');assert.equal(s.imapPort,'993');assert.equal(s.imapTlsMode,'TLS');assert.equal(s.initialImport,'NEW_ONLY');});
function reset(){const store=new Map();globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};}
const pair=(sessionId='a')=>({sessionId,expiresIn:900});
test('session signals rotation without persisting credentials',()=>{
 reset();const seen=[];const unsub=subscribeSession(s=>seen.push(s?.revision));
 const a=saveSession({...pair(),accessToken:'secret',refreshToken:'secret'},'a');
 assert.doesNotMatch(localStorage.getItem(SESSION_KEY),/secret|accessToken|refreshToken/);
 const b=saveSession(pair(),'a');
 assert.deepEqual(seen,[a.revision,b.revision]);assert.notEqual(a.revision,b.revision);unsub();
 assert.throws(()=>saveSession(pair('b'),'a'));
});
test('old bearer sessions are purged',()=>{reset();localStorage.setItem(SESSION_KEY,JSON.stringify({accessToken:'old'}));assert.equal(getSession(),null);assert.equal(localStorage.getItem(SESSION_KEY),null);});
test('logout tombstone hides in-flight session before purge',()=>{reset();saveSession(pair(),'a');invalidateSession('a');assert.equal(getSession(),null);assert.equal(getStoredSession().id,'a');assert.throws(()=>saveSession(pair(),'a'));purgeSession('a');assert.equal(localStorage.getItem(SESSION_KEY),null);assert.equal(localStorage.getItem(REVOKED_KEY),'a');});
test('stale logout cannot clear another session',()=>{reset();saveSession(pair(),'a');clearSession('a');saveSession(pair('b'),'b');assert.equal(clearSession('a'),false);assert.equal(getSession().id,'b');assert.equal(purgeSession('a'),false);});
test('corrupt storage is treated as no session',()=>{reset();localStorage.setItem(SESSION_KEY,'bad json');assert.equal(getSession(),null);});

test('External customer API email classification and owner extension settings are allowed without credentials leaking',()=>{
 const payload=settingsPayload('ALI_SONS',{ownerExtensionPointer:'/OWNERGENEXTN',emailResultMode:'CLASSIFICATION',emailTypePointer:'/type',emailOwnerExtensionPointer:'/ownerExtension',emailAccessToken:'private'});
 assert.deepEqual(payload,{ownerExtensionPointer:'/OWNERGENEXTN',emailResultMode:'CLASSIFICATION',emailTypePointer:'/type',emailOwnerExtensionPointer:'/ownerExtension'});
 assert.equal(providerDefaults('ALI_SONS').emailResultMode,'PHONE');
});
