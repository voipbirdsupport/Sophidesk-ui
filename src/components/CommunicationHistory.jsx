import {usePage,useQuery} from '../hooks/useQuery';
import {tickets} from '../services/ticketService';
import {Panel,SectionTitle,QueryState,EmptyState,Button} from '../reusable/UI';
import {Pagination} from '../reusable/DataTable';
import ChannelIcon from './ChannelIcon';
import GraphThreadHistory from './GraphThreadHistory';
import {dateTime,label} from '../utils/format';
import {useAuth} from '../auth/AuthProvider';
import {useMutation} from '../hooks/useMutation';
import {del} from '../services/helpers';
import {useState} from 'react';
import {ConfirmModal} from '../reusable/Modal';
import {IconButton} from '../reusable/UI';
import {RefreshCw,Trash2} from 'lucide-react';
export default function CommunicationHistory({ticketId,revision=0,poll=false}){const {admin}=useAuth();const deletion=useMutation();
const [pending,setPending]=useState(null);
const action=pending?.channel==='CALL'?'Delete call':'Delete message';
const pager=usePage();const q=useQuery(s=>tickets.events(ticketId,{range:'all',page:pager.page,size:pager.size},s),`events:${ticketId}:${pager.page}:${pager.size}:${revision}`,true,poll?20000:0);const rows=q.data?.content||[];return <div className="space-y-4"><GraphThreadHistory key={ticketId} ticketId={ticketId} revision={revision} poll={poll}/><Panel><SectionTitle title="Communication history" description="Newest activities first · Gulf Standard Time"><Button variant="secondary" icon={RefreshCw} onClick={q.reload} className="!py-1.5">Refresh</Button></SectionTitle><QueryState query={q}>{rows.length?<div className="divide-y divide-slate-100 px-4 sm:px-5">{rows.map(event=><article key={event.id} className="flex gap-3 py-4"><ChannelIcon channel={event.channel}/><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center justify-between gap-1.5"><p className="text-sm font-semibold text-ink">{label(event.eventType)}</p>
  <div className="ml-auto flex items-center gap-2">
    <time className="text-[11px] text-slate-500">{dateTime(event.occurredAt)}</time>
    {admin&&event.eventType!=='RESOLUTION_NOTE'&&<IconButton icon={Trash2}
      className="!p-2 !text-slate-400 hover:!bg-red-50 hover:!text-red-700"
      title={event.channel==='CALL'?'Delete call':'Delete message'}
      onClick={()=>{deletion.clear();setPending(event);}}/>}
  </div></div><div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 break-all text-xs text-slate-500">{event.fromAddress&&<span>From: {event.fromAddress}</span>}{event.toAddress&&<span>To: {event.toAddress}</span>}{event.agentExtension&&<span>Ext. {event.agentExtension}</span>}{event.durationSeconds!=null&&<span>{event.durationSeconds}s</span>}</div>{event.messageBody&&(event.channel==='EMAIL'&&event.eventType!=='RESOLUTION_NOTE'?<details className="mt-2 rounded-lg bg-slate-50 p-3"><summary className="cursor-pointer text-xs font-semibold text-slate-600">{event.mailSubject||"View recorded email activity"} {event.threadKey&&<span> · Thread {event.threadKey.slice(0,8)}</span>}</summary><div className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-700 [overflow-wrap:anywhere]">{event.messageBody}</div></details>:<div className="mt-2 whitespace-pre-wrap break-words rounded-lg bg-slate-50 p-3 text-sm leading-relaxed text-slate-700 [overflow-wrap:anywhere]">{event.messageBody}</div>)}{event.recordingRef&&<p className="mt-2 break-all text-xs text-slate-500">Recording reference: {event.recordingRef}</p>}</div></article>)}</div>:<EmptyState title="No communication history"/>}<Pagination pager={pager} pageInfo={q.data}/></QueryState></Panel>
  {admin&&pending&&<ConfirmModal title={action+'?'} confirmText={action}
    detail={`Remove ${label(pending.eventType)} from ${dateTime(pending.occurredAt)} (GST) from this ticket’s history? The ticket and audit record will remain. This cannot recall sent messages.`}
    busy={deletion.busy} error={deletion.error} onClose={()=>setPending(null)}
    onConfirm={()=>deletion.run(()=>del('/tickets/'+ticketId+'/events/'+pending.id),()=>{
      setPending(null);
      if(rows.length===1&&pager.page>0)pager.setPage(pager.page-1);
      else q.reload();
    },'Activity removed')}/>}
</div>;}
