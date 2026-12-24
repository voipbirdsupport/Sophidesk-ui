import {useState} from 'react';
import {RefreshCw} from 'lucide-react';
import {useAuth} from '../auth/AuthProvider';
import {useDepartments,useUsers} from '../hooks/useDirectory';
import {useQuery} from '../hooks/useQuery';
import {performance} from '../services/reportService';
import {gstToday,durationLabel,followupRate} from '../utils/performance';
import {PageHeader,Button,Panel,Field,Input,Select,QueryState,SectionTitle} from '../reusable/UI';
import DataTable from '../reusable/DataTable';
import PerformanceCards from '../components/PerformanceCards';
export default function Reports(){
 const {admin,user}=useAuth(), dept=useDepartments(), users=useUsers(admin);
 const [filters,setFilters]=useState(()=>({from:gstToday(),to:gstToday(),departmentId:'',agentId:''}));
 const [draft,setDraft]=useState(filters);const change=(k,v)=>setDraft(old=>({...old,[k]:v}));
 const valid=!!draft.from&&!!draft.to&&draft.from<=draft.to&&draft.to<=gstToday()&&(Date.parse(draft.to)-Date.parse(draft.from))/86400000<=365;
 const q=useQuery(s=>performance.report({...filters,departmentId:filters.departmentId||undefined,agentId:admin?(filters.agentId||undefined):undefined},s),`performance:${user.id}:${JSON.stringify(filters)}`,true,60000);
 const r=q.data, t=r?.tickets;const m=(row,k)=>row.metrics?.[k]??0;
 const columns=[{key:'displayName',label:'Agent',render:a=><span className="font-semibold">{a.displayName}<span className="block text-xs font-normal text-slate-500">Ext. {a.extension||'—'}</span></span>},
 {key:'solved',label:'Tickets solved',render:a=>a.solved??0},
 {key:'firstMessage',label:'First message reply',render:a=>durationLabel(a.firstMessageSeconds)},
 {key:'inbound',label:'Inbound answered',render:a=>m(a,'inboundAnswered')},{key:'missed',label:'Missed (unmapped)',render:a=>m(a,'inboundMissed')},
 {key:'outbound',label:'Outbound answered',render:a=>m(a,'outboundAnswered')},{key:'unanswered',label:'Outbound unanswered',render:a=>m(a,'outboundUnanswered')},
 {key:'messages',label:'Messages sent',render:a=>m(a,'messagesSent')},{key:'followed',label:'Follow-ups',render:a=>`${m(a,'followedUp')} / ${m(a,'trackableInbound')}`},{key:'rate',label:'Follow-up rate',render:a=>followupRate(a.metrics)},
 {key:'response',label:'Call response',render:a=>durationLabel(a.averageResponseSeconds)},{key:'closed',label:'Ticket closures',render:a=>m(a,'ticketsClosed')},{key:'lead',label:'Lead closures',render:a=>m(a,'leadsClosed')}];
 return <><PageHeader title="Agent performance" description={admin?'Compare customer service performance across agents and departments.':'Review your own call, message and follow-up performance.'}><Button variant="secondary" icon={RefreshCw} onClick={q.reload}>Refresh</Button></PageHeader>
 <Panel><form className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-5 xl:items-end" onSubmit={e=>{e.preventDefault();if(valid)setFilters({...draft});}}><Field label="From (GST)"><Input type="date" required max={gstToday()} value={draft.from} onChange={e=>change('from',e.target.value)}/></Field><Field label="To (GST)"><Input type="date" required max={gstToday()} min={draft.from} value={draft.to} onChange={e=>change('to',e.target.value)}/></Field><Field label="Department"><Select placeholder="All permitted departments" options={dept.options} value={draft.departmentId} onChange={e=>change('departmentId',e.target.value)}/></Field>{admin&&<Field label="Agent"><Select placeholder="All agents" options={users.options} value={draft.agentId} onChange={e=>change('agentId',e.target.value)}/></Field>}<Button type="submit" disabled={!valid}>Apply filters</Button>{!valid&&<p className="text-xs text-red-700 sm:col-span-2">Select a valid date range up to 366 days.</p>}</form></Panel>
 <QueryState query={q}>{r&&<><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-base font-bold">Performance KPIs</h2><span className="text-xs text-slate-500">{r.from} — {r.to} · GST</span></div><PerformanceCards report={r}/><Panel><SectionTitle title="Current ticket snapshot" description="Current state, not a date-range count"/><div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 xl:grid-cols-6">{[['Total',t?.total],['Open',t?.open],['In progress',t?.inProgress],['Resolved',t?.resolved],['Closed',t?.closed],['Open leads',t?.openLeads]].map(([label,n])=><div className="rounded-lg bg-slate-50 p-3" key={label}><p className="text-xs text-slate-500">{label}</p><p className="mt-1 text-xl font-bold tabular-nums">{n??'—'}</p></div>)}</div></Panel>
 <DataTable columns={columns} rows={(r.agents||[]).map(a=>({...a,rowId:a.userId||'unmapped'}))} rowKey="rowId" toolbar={<div><h2 className="font-semibold">Agent performance</h2><p className="text-xs text-slate-500">Actual handling user, not current ticket owner</p></div>} emptyDetail="No journaled activity for the selected filters."/>
 <Panel><SectionTitle title="How KPIs are calculated"/><div className="space-y-2 p-4 text-xs leading-relaxed text-slate-600"><p><strong>Tickets solved</strong> counts distinct tickets resolved or closed by each agent in the selected dates. First message reply averages the time from the first customer message to the first human message per ticket, credited on the reply date.</p><p><strong>Follow-up:</strong> A later outbound call attempt or accepted reply by the same agent on the same ticket, before the next answered inbound call for that agent and ticket.</p><p><strong>Response time:</strong> Time from inbound hang-up to the first answered outbound call's start or provider-accepted message. Unanswered calls count as attempts, not successful responses. Older calls without a recorded hang-up time are excluded from response timing.</p><p><strong>Lead closures:</strong> Closure actions on tickets classified as LEAD at closure time. This is not a conversion-to-sale rate. Deleted tickets are excluded; historical records remain stored.</p></div></Panel></>}</QueryState></>;
}
