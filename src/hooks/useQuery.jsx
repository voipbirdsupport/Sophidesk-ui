import {useEffect,useState,useCallback,useRef} from 'react';
export function useQuery(loader,key='',enabled=true,interval=0){
  const [revision,setRevision]=useState(0);const [state,setState]=useState({key:null,data:null,error:null,loading:true});
  const updateVersion=useRef(0);
  const updateData=useCallback(updater=>{
    updateVersion.current++;
    setState(s=>s.key===key?{...s,data:updater(s.data),error:null,loading:false}:s);
  },[key]);
  const reload=useCallback(()=>setRevision(v=>v+1),[]);
  useEffect(()=>{if(!enabled)return;const controller=new AbortController();let alive=true;let busy=false;async function load(initial){if(busy)return;busy=true;const version=updateVersion.current;if(initial)setState(s=>({key,data:s.key===key?s.data:null,error:null,loading:true}));try{const data=await loader(controller.signal);if(alive&&version===updateVersion.current)setState({key,data,error:null,loading:false});}catch(error){if(alive&&version===updateVersion.current&&!controller.signal.aborted)setState(s=>({key,data:s.key===key?s.data:null,error,loading:false}));}finally{busy=false;}}load(true);const timer=interval?setInterval(()=>{if(document.visibilityState==='visible')load(false);},interval):null;return()=>{alive=false;controller.abort();if(timer)clearInterval(timer);};},[key,enabled,revision,interval]);
  if(!enabled)return {data:null,error:null,loading:false,reload};
  return {...(state.key===key?state:{data:null,error:null,loading:true}),reload,updateData};
}
export function usePage(initialSize=25){const [page,setPage]=useState(0),[size,setSize]=useState(initialSize);return {page,size,setPage,setSize:n=>{setPage(0);setSize(n);},reset:()=>setPage(0)};}
