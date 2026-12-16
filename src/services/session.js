import {newId} from '../utils/format.js';

// Single localStorage record keeps rotating access/refresh token pairs together.
// A logout tombstone is published before removal so a refresh already in flight
// cannot make a signed-out session visible again. Refresh uses Web Locks or an
// atomic IndexedDB generation claim on a trusted HTTP LAN.
export const SESSION_KEY='omnicrm.v1.session';
export const REVOKED_KEY='omnicrm.v1.revoked-session';
const channel = typeof window !== 'undefined' && typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('omnicrm.v1.auth') : null;
const listeners = new Set();
export function getStoredSession(){try{const s=JSON.parse(localStorage.getItem(SESSION_KEY)||'null');return s?.id&&s?.accessToken&&s?.refreshToken?s:null;}catch{return null;}}
export const getSession=()=>{try{const s=getStoredSession();return s&&localStorage.getItem(REVOKED_KEY)!==s.id?s:null;}catch{return null;}};
const notify=()=>{for(const fn of listeners)fn(getSession());};
const publish=type=>{notify();channel?.postMessage({type});};
export function saveSession(tokens,id){
  if(!tokens?.accessToken||!tokens?.refreshToken||!id)throw new Error('Invalid authentication response');
  if(localStorage.getItem(REVOKED_KEY)===id)throw new Error('Session was signed out');
  const s={id,revision:newId(),accessToken:tokens.accessToken,refreshToken:tokens.refreshToken,expiresAt:Date.now()+Number(tokens.expiresIn||0)*1000};
  localStorage.setItem(SESSION_KEY,JSON.stringify(s));publish('session-changed');return s;
}
export function invalidateSession(expectedId){const s=getStoredSession();if(!s||expectedId&&s.id!==expectedId)return false;localStorage.setItem(REVOKED_KEY,s.id);publish('logout');return true;}
export function purgeSession(expectedId){const s=getStoredSession();if(s&&s.id===expectedId){localStorage.removeItem(SESSION_KEY);publish('logout');return true;}return false;}
export function clearSession(expectedId){const s=getStoredSession();if(!s||expectedId&&s.id!==expectedId)return false;invalidateSession(s.id);purgeSession(s.id);return true;}
export function subscribeSession(fn){listeners.add(fn);return ()=>listeners.delete(fn);}
if(typeof window!=='undefined')window.addEventListener('storage',e=>{if(e.key===SESSION_KEY||e.key===REVOKED_KEY||e.key===null)notify();});
if(channel)channel.onmessage=()=>notify(); // only state-change signals, never credentials

// Both records must exist and belong to the same local authentication session.
// In particular, undefined === undefined must not select a missing profile.
export function resolveSessionUser(profile,session){
  return profile && session && profile.id === session.id ? (profile.user ?? null) : null;
}
