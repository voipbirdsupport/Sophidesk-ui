import api from '../services/apiClient';
import {useAuth} from '../auth/AuthProvider';
import {useQuery} from '../hooks/useQuery';
import {Panel,SectionTitle,QueryState} from '../reusable/UI';
import {dateTime} from '../utils/format';
export default function WhatsAppRegistrationPanel({ticketId}){
 const {can}=useAuth();const show=can('INBOX:READ','TICKETS:READ');const q=useQuery(s=>api.get('/whatsapp-bot/tickets/'+ticketId+'/transcript',{signal:s}).then(r=>r.data),'whatsapp-registration:'+ticketId,show,30000);
 if(!show||!q.data?.length&&!q.error)return null;
 return <Panel><SectionTitle title="WhatsApp registration" description="Customer responses collected by the automated bot."/><QueryState query={q}><div className="divide-y divide-slate-100 px-4">{(q.data||[]).map((r,i)=><div key={i} className="py-3"><div className="flex flex-wrap justify-between gap-2"><span className="text-xs font-semibold text-slate-700">{r.label||'Customer message'}</span><span className="text-xs text-slate-400">{dateTime(r.occurredAt)}</span></div><p className="whitespace-pre-wrap break-words text-sm mt-1">{r.answer}</p></div>)}</div></QueryState></Panel>;
}
