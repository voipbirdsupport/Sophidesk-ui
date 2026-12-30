import {Actions,Navigator,salesBulkDelete} from './SalesActions';
import SalesEmail from './SalesEmail';
import {useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {createPortal} from 'react-dom';
import {ArrowLeft,Plus,Printer,Pencil} from 'lucide-react';
import {useAuth} from '../../auth/AuthProvider';
import {useQuery} from '../../hooks/useQuery';
import {useMutation} from '../../hooks/useMutation';
import {PageHeader,Button,QueryState,StatusBadge,ErrorState} from '../../reusable/UI';
import {estimates,detail,changeStatus} from '../../services/sales';
import {Directory,linkStyle,Choice} from './SalesUI';
import EstimateEditor,{number} from './EstimateEditor';
import {money} from './pricing';
import {Document,date} from './SalesDocument';
import {convertEstimate} from '../../services/sales';
import {ConfirmModal} from '../../reusable/Modal';
const amount=r=>money(r.currency,r.amount);
const match=(row,text)=>[number(row.number),row.customer,row.reference,row.status].join(' ').toLowerCase().includes(text);

export default function Estimates(){
  const {can}=useAuth();
  const navigate=useNavigate();
  const [converting,confirm]=useState(false);
  const conversion=useMutation();
  const [id,open]=useState(null);
  const [editing,edit]=useState(false);
  const [status,filter]=useState('All');
  const list=useQuery(estimates,'sales-estimates');
  const selected=useQuery(signal=>detail('estimates',id,signal),'estimate:'+id,!!id);
  const state=useMutation();
  const row=selected.data;
  const update=can('SALES_DOCUMENTS:UPDATE');
  const create=can('SALES_DOCUMENTS:CREATE');
  function show(next){state.clear();open(next);edit(false)}
  function saved(next){show(next);list.reload();selected.reload()}
  function mark(next){
    state.run(()=>changeStatus(row,next),()=>{list.reload();selected.reload()},'Estimate status updated');
  }
  const [pending,requestEdit]=useState(null);
  const editingRow=useQuery(signal=>detail('estimates',pending,signal),'edit:'+pending,!!pending);
  if(pending)return <><Button variant="secondary" onClick={()=>requestEdit(null)}>Back to list</Button><QueryState query={editingRow}>{editingRow.data&&<EstimateEditor  row={editingRow.data} onClose={()=>requestEdit(null)} onDone={next=>{requestEdit(null);show(next);list.reload()}}/>}</QueryState></>;
  const columns=[
    {key:'number',label:'Estimate',render:r=><button className={linkStyle} onClick={()=>show(r.id)}>{number(r.number)}</button>},
    {key:'date',label:'Date',render:r=>date(r.date)},
    {key:'reference',label:'Reference',render:r=>r.reference||'—'},
    {key:'customer',label:'Customer',render:r=><button className={linkStyle} onClick={()=>show(r.id)}>{r.customer}</button>},
    {key:'status',label:'Status',render:r=><StatusBadge value={r.status}/>},
    {key:'amount',label:'Amount',render:amount,className:'text-right',cellClass:'text-right font-semibold tabular-nums'}
  ];
  if(editing)return <EstimateEditor row={row} onDone={saved} onClose={()=>edit(false)}/>;
  if(!id)return <>
    <PageHeader eyebrow="Sales" title="Estimates" description="Prepare quotes and track customer decisions.">
      {create&&<Button icon={Plus} onClick={()=>edit(true)}>New estimate</Button>}
    </PageHeader>
    <Directory bulkDelete={can('SALES_DOCUMENTS:DELETE')?salesBulkDelete('estimates',r=>number(r.number)):undefined} actions={r=><Actions kind="estimates" row={r} label={number(r.number)} view={()=>show(r.id)} edit={()=>requestEdit(r.id)} removed={list.reload}/>} query={list} columns={columns} empty="No estimates yet" placeholder="Search customer, number or reference"
      filter={(r,s)=>match(r,s)&&(status==='All'||status.toUpperCase()===r.status)}
      extra={<Choice aria-label="Filter by status" values={['All','Draft','Sent','Accepted','Declined','Invoiced']} value={status} onChange={e=>filter(e.target.value)}/>}/>
  </>;
  return <>
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="secondary" icon={ArrowLeft} onClick={()=>show(null)}>All estimates</Button>
      {row&&<>
        <StatusBadge value={row.status}/>
        <span className="flex-1"/>
        {row.invoice?<a className={linkStyle} href={'/sales/invoices?id='+row.invoice}>View invoice</a>:
          create&&update&&['DRAFT','SENT','ACCEPTED'].includes(row.status)&&
          <Button disabled={state.busy||Number(row.amount)<=0} onClick={()=>{conversion.clear();confirm(true)}}>Convert to invoice</Button>}
        {converting&&<ConfirmModal title="Convert to invoice?" detail={`Create a draft invoice for ${row.billing.name} · ${money(row.document.currency,row.amount)}. This locks the estimate. You can edit the invoice before sending.`}
          busy={conversion.busy} error={conversion.error} confirmText="Create draft invoice" onClose={()=>confirm(false)}
          onConfirm={()=>conversion.run(()=>convertEstimate(row),invoice=>{navigate('/sales/invoices?id='+invoice)})}/>}
        {update&&row.status==='DRAFT'&&<Button variant="secondary" icon={Pencil} onClick={()=>edit(true)}>Edit</Button>}
        <Actions kind="estimates" row={row} label={number(row.number)} removed={()=>{show(null);list.reload()}}/>
        {update&&<SalesEmail key={row.id} row={row} number={number(row.number)} reload={()=>{list.reload();selected.reload()}}/>}
        <Button icon={Printer} onClick={()=>window.print()}>Print / Save PDF</Button>
      </>}
    </div>
    <QueryState query={selected}>{row&&<div className="grid items-start gap-4 xl:grid-cols-[19rem_minmax(0,1fr)]">
      <Navigator rows={list.data||[]} id={id} show={show} format={number} kind="Estimates" status={r=><StatusBadge value={r.status}/>}/>
      <div className="min-w-0 space-y-3">
        {update&&['DRAFT','SENT'].includes(row.status)&&<div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3 text-xs">
          {row.status==='DRAFT'?<>
            <span>Use Email PDF to send directly. Mark as sent only records a manual send.</span>
            <Button variant="secondary" busy={state.busy} onClick={()=>mark('SENT')}>Mark as sent</Button>
          </>:<><span>Record the customer’s decision</span><div className="flex gap-2">
            <Button variant="secondary" disabled={state.busy} onClick={()=>mark('DECLINED')}>Declined</Button>
            <Button disabled={state.busy} onClick={()=>mark('ACCEPTED')}>Accepted</Button></div></>}
        </div>}
        {state.error&&<ErrorState error={state.error}/>}
        {!row.company.name&&<p className="text-sm text-amber-700">Company details are missing. Ask an administrator to complete Sales settings, then save the draft again.</p>}
        <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-panel"><Document row={row}/></div>
        <p className="text-xs text-slate-500">Created {new Date(row.created).toLocaleString()} · Updated {new Date(row.updated).toLocaleString()}</p>
        {createPortal(<div className="sales-print"><Document row={row}/></div>,document.body)}
      </div>
    </div>}</QueryState>
  </>;
}
