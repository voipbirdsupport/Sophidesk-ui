import {useCallback,useEffect,useRef,useState} from 'react';
import {useLocation,useNavigate} from 'react-router-dom';
import {PhoneCall,X,ArrowRight} from 'lucide-react';
import {useAuth} from '../auth/AuthProvider';
import {useQuery} from '../hooks/useQuery';
import {callFollowups} from '../services/callFollowupService';
import {StatusBadge} from '../reusable/UI';
import {ownCallFollowup} from '../utils/performance';
export default function CallFollowup(){
  const {user,sessionId,can}=useAuth();const location=useLocation();const nav=useNavigate();
  const allowed=can('TICKETS:READ')&&!!user?.extension;const q=useQuery(s=>callFollowups.pending(s),`call-followups:${sessionId}:${user?.id}:${user?.extension}`,allowed,5000);
  const busy=useRef(false);const current=useRef({sessionId,path:location.pathname});current.current={sessionId,path:location.pathname};
  const [error,setError]=useState('');const [handled,setHandled]=useState([]);const rows=Array.isArray(q.data)?q.data:[];
  const next=rows.find(r=>ownCallFollowup(user,r)&&!handled.includes(r.eventId));
  const act=useCallback(async(item,open,automatic=false)=>{
    if(!item||busy.current)return;const before={...current.current};busy.current=true;setError('');
    try{const result=await callFollowups.acknowledge(item.eventId);if(current.current.sessionId!==before.sessionId)return;
      setHandled(xs=>[...xs.slice(-99),item.eventId]);q.reload();
      if(open&&(result.acknowledged||!automatic)&&(!automatic||current.current.path===before.path))nav(`/tickets/${item.ticketId}`);
    }catch{setError('Could not confirm this notification. Please retry.');}finally{busy.current=false;}
  },[nav,q.reload]);
  useEffect(()=>{
    if(!next||!allowed||document.visibilityState!=='visible'||!document.hasFocus())return;
    // Never navigate away from an editor or another active ticket automatically.
    if((location.pathname==='/'||location.pathname==='/contacts')&&!document.querySelector('dialog[open],[role="dialog"]')&&!document.activeElement?.matches('input,textarea,select,[contenteditable="true"]'))void act(next,true,true);
  },[next,allowed,location.pathname,act]);
  if(!allowed||!next)return null;
  return <section aria-live="polite" className="fixed bottom-4 right-4 z-40 w-[calc(100%-2rem)] max-w-sm rounded-xl border border-brand-200 bg-white p-4 shadow-xl">
    <div className="flex items-start gap-3"><div className="rounded-lg bg-brand-50 p-2 text-brand-700"><PhoneCall size={20}/></div><div className="min-w-0 flex-1"><p className="text-sm font-bold text-slate-900">Call completed</p><p className="mt-1 break-words text-sm text-slate-600">{next.customerName||next.phone||'Unknown caller'}</p><div className="mt-2 flex flex-wrap items-center gap-2"><StatusBadge value={next.customerType}/><span className="text-xs text-slate-500">Extension {next.agentExtension||'—'}</span></div></div><button type="button" className="rounded p-1 text-slate-500 hover:bg-slate-100" aria-label="Dismiss call notification" onClick={()=>act(next,false)}><X size={16}/></button></div>
    {next.classificationState==='PENDING'&&<p className="mt-2 text-xs text-amber-700">A&amp;S lookup pending. The call and ticket are saved.</p>}
    {error&&<p className="mt-2 text-xs text-red-700">{error}</p>}
    <button type="button" onClick={()=>act(next,true)} className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-brand-700 px-3 py-2 text-sm font-semibold text-white hover:bg-brand-800">Open ticket <ArrowRight size={15}/></button>
  </section>;
}
