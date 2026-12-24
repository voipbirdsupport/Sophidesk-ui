import {useState} from 'react';
import {Mail,ChevronDown,ChevronRight,RefreshCw,UserRound} from 'lucide-react';
import {usePage,useQuery} from '../hooks/useQuery';
import {inbox} from '../services/inboxService';
import {Panel,SectionTitle,Button,ErrorState} from '../reusable/UI';
import {Pagination} from '../reusable/DataTable';
import {dateTime} from '../utils/format';
import {useAuth} from '../auth/AuthProvider';

const direction={INBOUND:'Received',OUTBOUND:'Reply sent',OTHER:'Related email'};
function MailCard({message:m,initialOpen}){
  const [open,setOpen]=useState(initialOpen);
  return <article className="overflow-hidden rounded-lg border border-slate-200 bg-white">
    <button type="button" aria-expanded={open} onClick={()=>setOpen(v=>!v)} className="flex w-full min-w-0 items-start gap-2 p-2.5 text-left hover:bg-slate-50 sm:p-3">
      <span className="mt-1 text-slate-400">{open?<ChevronDown size={16}/>:<ChevronRight size={16}/>}</span>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700"><Mail size={17}/></span>
      <span className="min-w-0 flex-1"><span className="flex flex-wrap items-center justify-between gap-1"><span className="break-all text-sm font-semibold text-ink">{m.fromAddress||m.sender||'Unknown sender'}</span><time className="text-[11px] text-slate-500">{dateTime(m.occurredAt)}</time></span>
        <span className="mt-1 flex flex-wrap items-center gap-2"><span className={`rounded px-2 py-0.5 text-[10px] font-semibold ${m.direction==='OUTBOUND'?'bg-emerald-50 text-emerald-700':'bg-slate-100 text-slate-600'}`}>{direction[m.direction]||'Email'}</span>{m.actorName&&<span className="inline-flex items-center gap-1 text-xs font-medium text-brand-700"><UserRound size={12}/>{m.actorName}</span>}</span>
        <span className="mt-1 block truncate text-xs font-medium text-slate-600">{m.subject}</span>{!open&&<span className="mt-1 block truncate text-xs text-slate-500">{m.body}</span>}
      </span>
    </button>
    {open&&<div className="space-y-2 border-t border-slate-100 p-3 text-sm sm:p-4"><dl className="space-y-1 text-xs text-slate-600 [overflow-wrap:anywhere]">
      {m.sender&&m.sender!==m.fromAddress&&<div><dt className="inline font-semibold">Sender: </dt><dd className="inline">{m.sender}</dd></div>}
      {m.toAddresses&&<div><dt className="inline font-semibold">To: </dt><dd className="inline">{m.toAddresses}</dd></div>}
      {m.ccAddresses&&<div><dt className="inline font-semibold">Cc: </dt><dd className="inline">{m.ccAddresses}</dd></div>}
      </dl>{m.bodyKind!=='UNIQUE'&&<p className="text-xs text-slate-500">{m.bodyKind==='PREVIEW'?'Preview only. View original in Outlook for full content.':'Original body may include quoted messages.'}</p>}<div className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-700 [overflow-wrap:anywhere]">{m.body||'(No message text)'}</div></div>}
  </article>;
}
export default function GraphThreadHistory({ticketId,revision=0,poll=false}){
  const {can}=useAuth();const allowed=can('TICKETS:READ','INBOX:READ');const pager=usePage(25);
  const q=useQuery(s=>inbox.emailThread(ticketId,{range:'all',page:pager.page,size:pager.size},s),`email-thread:${ticketId}:${pager.page}:${pager.size}:${revision}`,allowed,poll?15000:0);
  if(!allowed)return null;
  if(q.error)return <ErrorState error={q.error} onRetry={q.reload}/>;
  const rows=q.data?.content||[];

  if(!rows.length&&!q.data?.totalElements)return null;
  const threads=new Map();
  for(const m of rows){const key=m.threadId||m.conversationId||m.id;if(!threads.has(key))threads.set(key,[]);threads.get(key).push(m);}
  return <Panel><SectionTitle title="Email conversations" description={`${q.data?.totalElements||0} separate messages · Newest first · Outlook mailbox history`}><Button variant="secondary" icon={RefreshCw} onClick={q.reload} className="!py-1.5">Refresh</Button></SectionTitle><div className="space-y-2 p-2.5 sm:p-3">{[...threads].map(([id,items])=><details key={id} className="rounded-lg border border-slate-200 p-3">
    <summary className="cursor-pointer text-sm font-semibold text-brand-800">{items[0].subject} · {items.length} on this page · {dateTime(items[0].occurredAt)}</summary>
    <div className="mt-3 space-y-2">{items.map((m,i)=><MailCard key={m.id} message={m} initialOpen={i===0}/>)}</div>
  </details>)}</div><Pagination pager={pager} pageInfo={q.data}/><p className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500">Messages visible in the connected mailbox. Older replies are backfilled separately; they do not create duplicate follow-up tasks.</p></Panel>;
}
