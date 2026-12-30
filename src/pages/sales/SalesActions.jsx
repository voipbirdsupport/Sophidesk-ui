import {useState} from 'react';
import {Eye,Pencil,Trash2} from 'lucide-react';
import {IconButton} from '../../reusable/UI';
import {ConfirmModal} from '../../reusable/Modal';
import {useAuth} from '../../auth/AuthProvider';
import {useMutation} from '../../hooks/useMutation';
import {del} from '../../services/helpers';

function draftRecord(kind,row){
  return kind==='customers'||(kind==='estimates'?row.status==='DRAFT':!row.sent);
}

function deletionReason(kind,row){
  if(!draftRecord(kind,row))return 'Issued records are locked';
  if(kind==='invoices'&&(row.source||row.estimate))return 'Linked to an estimate';
  return '';
}

function deleteRecord(kind,row){
  return del(`/sales/${kind}/${row.id}?version=${row.version}`);
}

export function salesBulkDelete(kind,label){
  return {
    canDelete:row=>!deletionReason(kind,row),
    remove:row=>deleteRecord(kind,row),
    label,
    detail:'Selected records will be deleted permanently. Issued or linked records are protected.',
  };
}

export function Actions({kind,row,label,view,edit,removed}){
  const {can}=useAuth();
  const [open,confirm]=useState(false);
  const mutation=useMutation();
  const draft=draftRecord(kind,row);
  const reason=deletionReason(kind,row);
  return <div className="inline-flex items-center gap-1">
    {view&&<IconButton title={'View '+label} icon={Eye} onClick={view}/>}
    {edit&&can('SALES_DOCUMENTS:UPDATE')&&<IconButton title={draft?'Edit '+label:'Only drafts can be edited'} disabled={!draft} icon={Pencil} onClick={edit}/>}
    {can('SALES_DOCUMENTS:DELETE')&&<IconButton title={reason||'Delete '+label} disabled={!!reason} icon={Trash2} onClick={()=>{mutation.clear();confirm(true)}}/>}
    {open&&<ConfirmModal title={'Delete '+label+'?'} detail="This action is permanent. Linked records are protected."
      confirmText="Delete" busy={mutation.busy} error={mutation.error} onClose={()=>confirm(false)}
      onConfirm={()=>mutation.run(()=>deleteRecord(kind,row),()=>{confirm(false);removed()},'Record deleted')}/>}
  </div>;
}

export function Navigator({rows=[],id,show,format,kind,status}){
  const [search,set]=useState('');
  const matches=rows.filter(r=>(r.customer+' '+format(r.number)).toLowerCase().includes(search.toLowerCase()));
  return <aside className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white shadow-panel xl:sticky xl:top-20 xl:block">
    <div className="space-y-3 border-b p-4"><h3 className="flex justify-between font-semibold">{kind}<span className="text-sm text-slate-500">{matches.length}</span></h3>
      <input className="w-full rounded-lg border bg-transparent px-3 py-2 text-sm" placeholder="Customer or number" aria-label={'Search '+kind} value={search} onChange={e=>set(e.target.value)}/></div>
    <div className="max-h-[65vh] space-y-1 overflow-auto p-2">
      {matches.map(r=><button key={r.id} onClick={()=>show(r.id)} aria-current={id===r.id}
        className={'block w-full space-y-2 rounded-lg border p-3 text-left text-xs '+(id===r.id?'border-brand-200 bg-brand-50 text-brand-900':'border-transparent hover:bg-slate-50')}>
        <span className="flex items-center justify-between gap-1"><strong className="text-brand-700">{format(r.number)}</strong>{status(r)}</span>
        <strong className="block truncate text-sm" title={r.customer}>{r.customer}</strong>
        <span className="flex flex-wrap justify-between gap-1"><span>{r.date}</span><b>{r.currency} {r.amount}</b></span></button>)}
      {!matches.length&&<p className="p-3 text-sm">No matches</p>}
    </div>
  </aside>;
}
