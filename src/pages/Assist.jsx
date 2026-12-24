import {Monitor, ShieldCheck} from 'lucide-react';
import {useSearchParams} from 'react-router-dom';
import {useAuth} from '../auth/AuthProvider';
import {useQuery} from '../hooks/useQuery';
import {PageHeader, Panel, QueryState} from '../reusable/UI';
import {tickets} from '../services/ticketService';
import {shortId} from '../utils/format';

export default function Assist(){
  const [params]=useSearchParams();
  const id=params.get('ticket');
  const linked=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id||'');
  const {user}=useAuth();
  const ticket=useQuery(()=>tickets.get(id), 'assist:'+id, linked);
  return <div className="space-y-4">
    <PageHeader title="Assist" back={linked ? '/tickets/'+id : '/tickets'} description="Remote support for your customers"/>
    <Panel>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div className="min-w-0">
          <span className="text-xs text-slate-500">Support agent</span>
          <p className="break-words text-sm font-semibold text-ink">{user.displayName}</p>
        </div>
        {linked && <QueryState query={ticket}>{ticket.data && <div className="min-w-0 sm:text-right">
          <span className="text-xs text-slate-500">Ticket · {shortId(id)}</span>
          <p className="break-words text-sm font-semibold text-ink">{ticket.data.subject}</p>
        </div>}</QueryState>}
      </div>
      <div className="flex flex-col items-center px-5 py-16 text-center">
        <span className="rounded-2xl bg-brand-50 p-4 text-brand-800"><Monitor size={32}/></span>
        <h2 className="mt-5 text-lg font-semibold text-ink">Remote assistance is coming soon</h2>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-600">Personal Assist numbers and customer invitation links will appear here once remote support is enabled.</p>
        <p className="mt-6 flex items-center gap-2 text-xs text-slate-500"><ShieldCheck size={16}/>No invitation sent or device connected.</p>
      </div>
    </Panel>
  </div>;
}
