import {departmentLabel} from '../utils/recordNames';
import {useState} from 'react';
import {Link,useSearchParams} from 'react-router-dom';
import {Phone,RefreshCw,ArrowUpRight,Plus} from 'lucide-react';
import {inbox} from '../services/inboxService';
import {tickets} from '../services/ticketService';
import {usePage,useQuery} from '../hooks/useQuery';
import {useAuth} from '../auth/AuthProvider';
import {PageHeader,Panel,Detail,StatusBadge,Button,EmptyState,QueryState,Select,Field} from '../reusable/UI';
import CustomerProfilePanel from '../components/CustomerProfilePanel';
import DataTable from '../reusable/DataTable';
import {dateTime,shortId,activeTicket} from '../utils/format';
export default function ContactLookup(){const [params]=useSearchParams();const phone=params.get('phone')||'';return <ContactWorkspace key={phone} phone={phone}/>;}
function ContactWorkspace({phone}){
 const valid=/^\+[1-9][0-9]{6,14}$/.test(phone);const pager=usePage();const {can}=useAuth();const [selection,setSelection]=useState('');
 const q=useQuery(s=>inbox.contact({range:'all',page:pager.page,size:pager.size,phone},s),`contact:${phone}:${pager.page}:${pager.size}`,valid,10000);
 const rows=q.error?[]:q.data?.content||[];
 const lookup=useQuery(signal=>inbox.contact({range:'all',page:0,size:25,phone},signal),'contact-profile-lookup:'+phone,valid,10000);
 const known=lookup.error?[]:lookup.data?.content||[];
 const selected=known.find(t=>t.ticketId===selection)?.ticketId||known.find(activeTicket)?.ticketId||known[0]?.ticketId||'';
 const chosen=known.find(t=>t.ticketId===selected);
 const profile=useQuery(()=>tickets.get(selected),`contact-profile:${selected}`,!!selected,10000);
 const refresh=()=>{q.reload();lookup.reload();profile.reload();};
 return <><PageHeader title="Customer contact" eyebrow="3CX · Contact lookup" description="Review customer details and permitted tickets." back="/inbox"><Button variant="secondary" icon={RefreshCw} onClick={refresh} disabled={!valid}>Refresh</Button></PageHeader>
 {!valid?<Panel><EmptyState title="Invalid or missing phone number" detail="Open this screen from an authorized 3CX CRM contact lookup."/></Panel>:<><Panel><div className="flex flex-wrap items-center justify-between gap-3 p-3 sm:p-4"><div className="flex min-w-0 items-center gap-2.5"><span className="shrink-0 rounded-lg bg-brand-50 p-2 text-brand-700"><Phone size={19}/></span><Detail name="Detected phone number" value={phone}/>{chosen&&<StatusBadge value={chosen.status}/>}</div>{chosen?<Link to={`/tickets/${chosen.ticketId}`} className="inline-flex items-center gap-1.5 rounded-lg bg-brand-700 px-3 py-2 text-xs font-semibold text-white hover:bg-brand-800">Open ticket <ArrowUpRight size={14}/></Link>:!lookup.loading&&!lookup.error&&can('TICKETS:CREATE')&&<Link to={`/tickets?newPhone=${encodeURIComponent(phone)}`} className="inline-flex items-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-800 hover:bg-brand-100"><Plus size={14}/> New ticket</Link>}</div></Panel>
 {known.length>0&&<><div className="max-w-xl min-w-0"><Field label="View customer profile from ticket"><Select value={selected} options={known.map(t=>({value:t.ticketId,label:`${departmentLabel(t)} · ${t.subject} · ${shortId(t.ticketId)}`}))} onChange={e=>setSelection(e.target.value)}/></Field></div><QueryState query={profile}>{profile.data&&<CustomerProfilePanel key={selected} ticket={profile.data} onSaved={refresh}/>}</QueryState></>}
 <DataTable query={q} pager={pager} rowKey="ticketId" rows={rows} columns={[{key:'subject',label:'Ticket',render:t=><Link className="font-semibold text-brand-700 hover:underline" to={`/tickets/${t.ticketId}`}>{t.subject} · {shortId(t.ticketId)}</Link>},{key:'customerName',label:'Customer'},{key:'customerType',label:'Type',render:t=><StatusBadge value={t.customerType}/>},{key:'status',label:'Status',render:t=><StatusBadge value={t.status}/>},{key:'departmentId',label:'Department',render:departmentLabel},{key:'lastActivity',label:'Last activity (GST)',render:t=>dateTime(t.lastActivity)}]} actions={t=><Link aria-label="Open ticket" title="Open ticket" className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-brand-200 px-2 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-50" to={`/tickets/${t.ticketId}`}>Open <ArrowUpRight size={14}/></Link>} emptyTitle="New caller / no visible ticket yet" emptyDetail="After hang-up, a journaled call creates an OPEN ticket when no active ticket exists. This page refreshes automatically. Existing restricted tickets are not exposed."/>
 {rows.length===0&&!lookup.loading&&!lookup.error&&can('TICKETS:CREATE')&&<div className="flex flex-wrap items-center gap-3"><span className="text-xs text-slate-500">Use only if a manual record is required; wait for automatic call journaling first.</span></div>}
 <p className="text-xs text-slate-500">Profile and ticket history are restricted to your permitted departments and tickets. Opening this screen does not create a ticket.</p></>}</>;
}
