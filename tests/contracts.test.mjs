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
const pair=(n=1)=>({accessToken:`access-${n}`,refreshToken:`refresh-${n}`,expiresIn:900});
test('session stores rotated token pair together and notifies subscribers',()=>{reset();let seen=[];const unsub=subscribeSession(s=>seen.push(s?.accessToken));saveSession(pair(),'a');saveSession(pair(2),'a');assert.deepEqual(seen,['access-1','access-2']);assert.equal(getSession().refreshToken,'refresh-2');unsub();});
test('logout tombstone hides in-flight session before purge',()=>{reset();saveSession(pair(),'a');invalidateSession('a');assert.equal(getSession(),null);assert.equal(getStoredSession().id,'a');assert.throws(()=>saveSession(pair(2),'a'));purgeSession('a');assert.equal(localStorage.getItem(SESSION_KEY),null);assert.equal(localStorage.getItem(REVOKED_KEY),'a');});
test('stale logout cannot clear another session',()=>{reset();saveSession(pair(),'a');clearSession('a');saveSession(pair(2),'b');assert.equal(clearSession('a'),false);assert.equal(getSession().id,'b');assert.equal(purgeSession('a'),false);});
test('corrupt storage is treated as no session',()=>{reset();localStorage.setItem(SESSION_KEY,'bad json');assert.equal(getSession(),null);});

test('External customer API email classification and owner extension settings are allowed without credentials leaking',()=>{
 const payload=settingsPayload('ALI_SONS',{ownerExtensionPointer:'/OWNERGENEXTN',emailResultMode:'CLASSIFICATION',emailTypePointer:'/type',emailOwnerExtensionPointer:'/ownerExtension',emailAccessToken:'private'});
 assert.deepEqual(payload,{ownerExtensionPointer:'/OWNERGENEXTN',emailResultMode:'CLASSIFICATION',emailTypePointer:'/type',emailOwnerExtensionPointer:'/ownerExtension'});
 assert.equal(providerDefaults('ALI_SONS').emailResultMode,'PHONE');
});
