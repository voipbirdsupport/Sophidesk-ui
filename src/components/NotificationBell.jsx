import {useEffect,useRef,useState} from 'react';
import {Bell,CheckCheck,ArrowUpRight,RefreshCw,Clock3,ListTodo,CalendarClock} from 'lucide-react';
import {Link,useLocation,useNavigate} from 'react-router-dom';
import {useAuth} from '../auth/AuthProvider';
import {useQuery} from '../hooks/useQuery';
import {assignmentNotifications as api,todoNotifications as todoApi,pendingLeaveAlerts} from '../services/notificationService';
import {reminders} from '../services/ticketService';
import {getSession} from '../services/session';
import {ownAssignmentNotifications,unreadBadge} from '../utils/notifications';
import {calendarDate,dateTime,label} from '../utils/format';
import {StatusBadge,ErrorState} from '../reusable/UI';
import {useWorkspaceFeatures} from '../features/WorkspaceFeatures';
import ChannelIcon from './ChannelIcon';
export default function NotificationBell(){
 const {user,sessionId,can}=useAuth();const nav=useNavigate();const location=useLocation();
 const allowed=can('TICKETS:READ'),taskAllowed=can('TICKETS:READ','TASKS:READ');
 const q=useQuery(s=>api.list(s),`assignment-notifications:${sessionId}:${user?.id}`,allowed,5000);
 const todos=useQuery(s=>todoApi.list(s),`todo-notifications:${sessionId}:${user?.id}`,can('TODOS:READ'),5000);
 const features=useWorkspaceFeatures().data;
 const leaveAllowed=features?.EMPLOYEES===true&&can('LEAVE_REVIEW:READ');
 const leave=useQuery(pendingLeaveAlerts,`pending-leave:${sessionId}:${user?.id}`,leaveAllowed,10000);
 const leaveCount=leave.error?0:leave.data?.pendingCount||0;
 const due=useQuery(s=>reminders.list({range:'all',dueOnly:true,page:0,size:1},s),`bell-reminders:${sessionId}:${user?.id}`,taskAllowed,30000);
 const tickets=q.error?[]:ownAssignmentNotifications(user,q.data?.items);
 const todoItems=todos.error?[]:(todos.data?.items||[]).map(item=>({...item,todo:true}));
 const items=[...tickets,...todoItems].sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt)).slice(0,25);
 const ticketCount=q.error?0:q.data?.unreadCount||0;
 const todoCount=todos.error?0:todos.data?.unreadCount||0;
 const count=ticketCount+todoCount;
 const badge=unreadBadge(count+leaveCount);const dueCount=due.error?0:due.data?.totalElements||0;
 function refresh(){q.reload();todos.reload();leave.reload();}
 const [open,setOpen]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const box=useRef(null),trigger=useRef(null),inFlight=useRef(false);
 useEffect(()=>{setOpen(false);setError('');},[location.pathname,sessionId]);
 useEffect(()=>{if(!open)return;const outside=e=>{if(!box.current?.contains(e.target))setOpen(false);};const key=e=>{if(e.key==='Escape'){setOpen(false);trigger.current?.focus();}};document.addEventListener('pointerdown',outside);document.addEventListener('keydown',key);return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',key);};},[open]);
 async function act(item){
  if(inFlight.current)return;inFlight.current=true;setBusy(true);setError('');
  try{
    if(item){
      if(!item.readAt)await (item.todo?todoApi:api).read(item.id);
    }else{
      const requests=[];
      if(ticketCount)requests.push(api.readAll());
      if(todoCount)requests.push(todoApi.readAll());
      const results=await Promise.allSettled(requests);
      if(results.some(result=>result.status==='rejected'))throw new Error('Read update failed.');
    }
    if(getSession()?.id!==sessionId)return;
    if(item){
      setOpen(false);
      if(item.todo)nav(item.completed?'/todos?completed=true':'/todos');
      else nav(`/tickets/${item.ticketId}`);
    }
  }catch{setError('Unable to update notifications. Please try again.');}
  finally{if(getSession()?.id===sessionId)refresh();inFlight.current=false;setBusy(false);}
 }
 return <div ref={box} className="relative shrink-0"><button ref={trigger} type="button" onClick={()=>{setOpen(v=>!v);if(!open){refresh();due.reload();}}} aria-expanded={open} aria-label={`Notifications: ${count} unread assignments, ${leaveCount} pending leave requests, ${dueCount} due reminders`} title="Notifications" className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-600"><Bell size={18}/>{badge&&<span className="absolute -right-1 -top-1 grid min-w-[19px] place-items-center rounded-full bg-red-600 px-1 py-0.5 text-[10px] font-bold leading-tight text-white">{badge}</span>}{!badge&&dueCount>0&&<span aria-hidden="true" className="absolute right-0.5 top-0.5 h-2.5 w-2.5 rounded-full bg-amber-500 ring-2 ring-white"/>}</button>
 {open&&<section aria-label="Notifications" className="fixed inset-x-2 top-[calc(var(--header-height)+8px)] z-50 flex max-h-[min(70vh,540px)] min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-float sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[360px]">
 <div className="flex flex-wrap items-center justify-between gap-1 border-b border-slate-100 px-3 py-2.5"><div><h2 className="text-sm font-bold text-ink">Notifications</h2><p aria-live="polite" className="text-[11px] text-slate-500">{count} unread assignment{count===1?'':'s'}</p></div><div className="flex items-center gap-2"><button type="button" title="Refresh" aria-label="Refresh notifications" onClick={refresh} className="rounded p-2 text-slate-500 hover:bg-slate-100"><RefreshCw size={14}/></button><button type="button" disabled={busy||!count} onClick={()=>act(null)} className="flex items-center gap-1 rounded-md px-2 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-50 disabled:opacity-40"><CheckCheck size={14}/> Mark assignments read</button></div></div>
 <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{leave.error&&<div className="p-2"><ErrorState error={leave.error} onRetry={leave.reload}/></div>}
 {leaveCount>0&&<div className="border-b border-amber-200 bg-amber-50/60 px-3 py-3">
   <Link to="/leave" onClick={()=>setOpen(false)} className="flex items-center justify-between gap-2 text-xs font-bold text-brand-700 hover:underline">
     <span className="flex min-w-0 items-center gap-2"><CalendarClock size={16} className="shrink-0"/> Pending leave requests ({leaveCount})</span>
     <ArrowUpRight size={14} className="shrink-0"/>
   </Link>
   <ul className="mt-2 space-y-1.5 pl-6 text-xs text-slate-700">
     {leave.data.items.map(item=><li key={item.id} className="break-words">
       <span className="font-semibold">{item.name}</span> · {label(item.kind)} · {calendarDate(item.startsOn)}–{calendarDate(item.endsOn)}
       <time className="block text-[10px] text-slate-500">{dateTime(item.requestedAt)}</time>
     </li>)}
   </ul>
 </div>}
 {q.error&&<div className="p-2"><ErrorState error={q.error} onRetry={q.reload}/></div>}{todos.error&&<div className="p-2"><ErrorState error={todos.error} onRetry={todos.reload}/></div>}{((allowed&&q.loading&&!q.data)||(todos.loading&&!todos.data))&&!items.length?<p className="p-4 text-center text-xs text-slate-500">Loading notifications…</p>:items.length?items.map(item=><button key={(item.todo?'todo:':'ticket:')+item.id} type="button" disabled={busy} onClick={()=>act(item)} className={`flex w-full min-w-0 items-start gap-2.5 border-b border-slate-100 px-3 py-3 text-left hover:bg-slate-50 ${item.readAt?'':'bg-brand-50/60'}`}>{item.todo?<ListTodo size={16} className="shrink-0 text-brand-700"/>:<ChannelIcon channel={item.channel}/>}<span className="min-w-0 flex-1"><span className="flex items-center gap-1.5 text-xs font-semibold text-ink">{!item.readAt&&<span aria-label="Unread" className="h-2 w-2 shrink-0 rounded-full bg-brand-600"/>}{item.todo?'To-do assigned to you':'Ticket assigned to you'}</span><span className="mt-1 block break-words text-xs text-slate-600 [overflow-wrap:anywhere]">{item.subject}</span><span className="mt-1.5 flex flex-wrap items-center gap-1.5">{!item.todo&&<StatusBadge value={item.status}/>}<time className="text-[10px] text-slate-500">{dateTime(item.createdAt)}</time></span><span className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-brand-700">{item.todo?'Open To-do':'Open ticket'} <ArrowUpRight size={12}/></span></span></button>):<p className="p-5 text-center text-xs text-slate-500">No assignment notifications.</p>}</div>
 {error&&<p role="alert" className="p-2 text-xs text-red-700">{error}</p>}
 {taskAllowed&&<Link to="/reminders" onClick={()=>setOpen(false)} className="flex shrink-0 items-center justify-between gap-2 border-t border-slate-200 px-3 py-3 text-xs font-semibold text-brand-700 hover:bg-brand-50"><span className="flex items-center gap-2"><Clock3 size={15}/> Task reminders</span><span>{due.error?'Unavailable':due.data?`${due.data.totalElements||0} due`:'View'}</span></Link>}
 <p className="shrink-0 px-3 py-2 text-[10px] text-slate-500">Latest 25 assignments · unread count includes all visible assignments</p></section>}
 </div>;
}
