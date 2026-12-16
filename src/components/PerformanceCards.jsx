import {PhoneIncoming,PhoneOutgoing,MessageSquare,Timer,CheckCircle2,Target,ClipboardCheck,Users} from 'lucide-react';
import {durationLabel,followupRate} from '../utils/performance';
const count=n=>n==null?'—':Number(n).toLocaleString('en-AE');
export default function PerformanceCards({report}){const m=report?.metrics;const cells=[
 ['Inbound answered',count(m?.inboundAnswered),PhoneIncoming,'bg-blue-50 text-blue-700','Answered customer calls'],
 ['Outbound answered',count(m?.outboundAnswered),PhoneOutgoing,'bg-emerald-50 text-emerald-700','Successful outbound calls'],
 ['Outbound messages',count(m?.messagesSent),MessageSquare,'bg-violet-50 text-violet-700','Provider-accepted replies'],
 ['Avg. response time',durationLabel(report?.averageResponseSeconds),Timer,'bg-amber-50 text-amber-700',`${count(m?.responded)} measured responses`],
 ['Followed up',count(m?.followedUp),ClipboardCheck,'bg-brand-50 text-brand-700',`Of ${count(m?.trackableInbound)} trackable inbound calls`],
 ['Follow-up rate',followupRate(m),Target,'bg-sky-50 text-sky-700','Same-agent follow-up attempts'],
 ['Ticket closures',count(m?.ticketsClosed),CheckCircle2,'bg-emerald-50 text-emerald-700','Closed during selected period'],
 ['Lead closures',count(m?.leadsClosed),Users,'bg-indigo-50 text-indigo-700','Lead ticket closure events']];
 return <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">{cells.map(([title,value,Icon,tone,hint])=><article key={title} className="min-w-0 rounded-xl border border-slate-200 bg-white p-3.5 shadow-panel sm:p-4"><div className="flex items-center gap-2"><span className={`rounded-lg p-2 ${tone}`}><Icon size={18}/></span><p className="text-xs font-semibold text-slate-600">{title}</p></div><p className="mt-3 break-words text-2xl font-bold tracking-tight tabular-nums text-ink">{value}</p><p className="mt-1 text-[11px] leading-relaxed text-slate-500">{hint}</p></article>)}</div>;
}
