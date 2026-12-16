import {getSession} from './session.js';

// Web Locks are unavailable on ordinary HTTP LAN origins. IndexedDB read-write
// transactions supply an atomic, origin-wide claim instead. Never steal a claim:
// a tab might have sent its refresh token before crashing. Re-login on uncertainty.
const databaseName='omnicrm-auth-coordination-v1';
const storeName='refreshClaims';
const generationKey=s=>`${s.id}:${s.revision||'legacy'}`;

function openDatabase(){
  return new Promise((resolve,reject)=>{
    if(!globalThis.indexedDB){reject(new Error('Browser session coordination is unavailable.'));return;}
    const request=globalThis.indexedDB.open(databaseName,1);
    let expired=false;
    const timer=setTimeout(()=>{expired=true;reject(new Error('Browser session coordination timed out.'));},5000);
    request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains(storeName))request.result.createObjectStore(storeName,{keyPath:'id'});};
    request.onsuccess=()=>{clearTimeout(timer);if(expired){request.result.close();return;}resolve(request.result);};
    request.onerror=()=>{clearTimeout(timer);reject(request.error||new Error('Browser session coordination failed.'));};
    request.onblocked=()=>{clearTimeout(timer);expired=true;reject(new Error('Browser session coordination is blocked.'));};
  });
}

export async function claimRefreshGeneration(session){
  if(!session?.id)throw new Error('Session is unavailable.');
  const db=await openDatabase();
  try{
    return await new Promise((resolve,reject)=>{
      let claimed=false;
      const tx=db.transaction(storeName,'readwrite');
      const store=tx.objectStore(storeName),id=generationKey(session);
      const read=store.get(id);
      read.onsuccess=()=>{if(!read.result){store.add({id,createdAt:Date.now()});claimed=true;}};
      tx.oncomplete=()=>resolve(claimed);
      tx.onabort=()=>reject(tx.error||new Error('Browser session coordination was aborted.'));
      tx.onerror=()=>{}; // Abort is authoritative; do not suppress transactional errors.
    });
  }finally{db.close();}
}

export async function waitForRotation(stale,timeoutMs=26000){
  const deadline=Date.now()+timeoutMs;
  for(;;){
    const current=getSession();
    if(!current||current.id!==stale.id)throw new Error('Session changed.');
    if(current.accessToken!==stale.accessToken)return current;
    if(Date.now()>=deadline)throw new Error('Session refresh could not be confirmed. Please sign in again.');
    await new Promise(resolve=>setTimeout(resolve,150));
  }
}
