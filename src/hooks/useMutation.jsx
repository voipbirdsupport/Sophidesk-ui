import {useRef,useState} from 'react';
import {useToast} from '../reusable/Toast';
export function useMutation(){const [busy,setBusy]=useState(false),[error,setError]=useState(null);const lock=useRef(false);const toast=useToast();return {busy,error,clear:()=>setError(null),run:async(fn,onDone,message='Changes saved')=>{if(lock.current)return;lock.current=true;setBusy(true);setError(null);try{const result=await fn();onDone?.(result);if(message)toast(message);return result;}catch(e){setError(e);return undefined;}finally{lock.current=false;setBusy(false);}}};}
