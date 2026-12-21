import {useState} from 'react';
import {Link} from 'react-router-dom';
import {Pencil,UserRound,ArrowUpRight} from 'lucide-react';
import {useAuth} from '../auth/AuthProvider';
import {customers} from '../services/ticketService';
import {customerForm,customerPayload} from '../utils/customerProfile';
import {Button,Panel,SectionTitle,Detail,StatusBadge,Field,Input} from '../reusable/UI';
import RecordEditor from '../reusable/RecordEditor';
import DataTable from '../reusable/DataTable';
import {usePage,useQuery} from '../hooks/useQuery';
import {dateTime,shortId} from '../utils/format';
import ChannelIcon from './ChannelIcon';
const fields=[['name','Full name','text',250],['email','Email address','email',254],['phone1','Phone 1 (primary)','tel',40],['phone2','Phone 2 (optional)','tel',40],['whatsapp1','WhatsApp 1 (optional)','tel',40],['whatsapp2','WhatsApp 2 (optional)','tel',40]];
export default function CustomerProfilePanel({ticket:t,onSaved}){
  const {can}=useAuth();const [editing,setEditing]=useState(null);const p=customerForm(t);
  return <><Panel><SectionTitle title="Customer profile"><StatusBadge value={t.customerType}/></SectionTitle>
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-3 py-2 sm:px-4"><div className="flex min-w-0 items-center gap-3"><span className="rounded-lg bg-brand-50 p-2 text-brand-700"><UserRound size={21}/></span><div className="min-w-0"><p className="break-words font-semibold text-ink">{p.name||'New / unnamed customer'}</p><p className="mt-1 text-xs text-slate-500">{t.customerProfile?`Customer ${shortId(t.customerProfile.id)}`:'Customer details not saved yet'} · Department contact record</p></div></div>{can('TICKETS:READ','TICKETS:UPDATE')&&<Button variant="secondary" icon={Pencil} onClick={()=>setEditing(customerForm(t))}>{p.name?'Edit customer':'Add customer details'}</Button>}</div>
    <dl className="grid grid-cols-1 gap-x-3 gap-y-3 p-3 min-[420px]:grid-cols-2 sm:grid-cols-3 sm:p-4">{fields.map(([key,label])=><Detail key={key} name={label} value={p[key]||'—'}/>)}<Detail name="External customer ID" value={t.customerExternalId}/><Detail name="External owner extension" value={t.customerOwnerExtension}/><Detail name="Classification" value={<StatusBadge value={t.classificationState}/>}/></dl>
    <p className="px-3 pb-3 sm:px-4 text-xs leading-relaxed text-slate-500">Saved phone and WhatsApp numbers and email identify this customer on future communications in this department. Original communication addresses remain in the ticket history.</p>
  </Panel>{editing&&<RecordEditor wide title="Customer details" description="Save the customer's known contact details. Phone 2 and both WhatsApp numbers are optional. Removing an address stops future automatic matches using that address." initial={editing} onClose={()=>setEditing(null)} onDone={()=>onSaved?.()} onSave={form=>customers.update(t.id,customerPayload(form))} render={(form,set)=><div className="grid gap-3 sm:grid-cols-2">{fields.map(([key,label,type,maxLength])=><Field key={key} label={label}><Input type={type} maxLength={maxLength} placeholder={type==='tel'?'+971…':type==='email'?'customer@example.com':'Customer name'} value={form[key]} onChange={e=>set(key,e.target.value)}/></Field>)}<p className="text-xs leading-relaxed text-slate-500 sm:col-span-2">Keep at least one valid phone, WhatsApp number or email. Numbers are normalized to international format; use an explicit country code for non-UAE numbers.</p></div>}/>}</>;
}
export function CustomerTicketHistory({ticketId}){
  const pager=usePage();const q=useQuery(s=>customers.history(ticketId,{range:'all',page:pager.page,size:pager.size},s),`customer-history:${ticketId}:${pager.page}:${pager.size}`,true,15000);
  return <DataTable query={q} pager={pager} columns={[{key:'subject',label:'Ticket',render:t=><Link className="font-semibold text-brand-700 hover:underline" to={`/tickets/${t.id}`}>{t.subject} · {shortId(t.id)}</Link>},{key:'channel',label:'Channel',render:t=><ChannelIcon channel={t.channel} withLabel/>},{key:'status',label:'Status',render:t=><StatusBadge value={t.status}/>},{key:'createdAt',label:'Created (GST)',render:t=>dateTime(t.createdAt)}]} actions={t=><Link title="Open ticket" aria-label="Open ticket" to={`/tickets/${t.id}`} className="rounded-lg p-2 text-brand-700 hover:bg-brand-50"><ArrowUpRight size={16}/></Link>} emptyDetail="No related tickets are visible within your permissions."/>;
}
