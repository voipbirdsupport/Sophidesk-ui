import {useEffect} from 'react';
import {getSession} from '../services/session';

const idleMs=20*60*1000;
const events=['pointerdown','pointermove','keydown','touchstart','wheel'];

export default function useIdleLogout(sessionId,logout){
  useEffect(()=>{
    if(!sessionId)return;
    const key=`sophidesk.last-activity:${sessionId}`;
    let last=Date.now();
    let signingOut=false;
    function sync(){
      try{
        const stored=Number(localStorage.getItem(key));
        if(stored>0&&stored<=Date.now())last=Math.max(last,stored);
      }catch{}
    }
    function check(){
      sync();
      if(signingOut||Date.now()-last<idleMs||getSession()?.id!==sessionId)return;
      signingOut=true;
      void logout().catch(()=>{});
    }
    try{
      const previous=Number(localStorage.getItem(key));
      if(previous>0&&previous<=Date.now())last=previous;
      else localStorage.setItem(key,String(last));
    }catch{}
    function record(event){
      if(!event.isTrusted||document.visibilityState!=='visible')return;
      check();
      if(signingOut||Date.now()-last<1000)return;
      last=Date.now();
      try{localStorage.setItem(key,String(last));}catch{}
    }
    for(const event of events)window.addEventListener(event,record,{passive:true});
    window.addEventListener('focus',check);
    document.addEventListener('visibilitychange',check);
    const timer=setInterval(check,1000);
    check();
    return ()=>{
      clearInterval(timer);
      for(const event of events)window.removeEventListener(event,record);
      window.removeEventListener('focus',check);
      document.removeEventListener('visibilitychange',check);
      if(getSession()?.id!==sessionId){
        try{localStorage.removeItem(key);}catch{}
      }
    };
  },[sessionId,logout]);
}
