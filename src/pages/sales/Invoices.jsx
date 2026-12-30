import {Banknote,CalendarClock,CalendarRange,AlarmClock,Hourglass} from 'lucide-react';
import {Actions,Navigator,salesBulkDelete} from './SalesActions';
import SalesEmail from './SalesEmail';
import {useState} from 'react';
import {createPortal} from 'react-dom';
import {useSearchParams} from 'react-router-dom';
import {ArrowLeft,Plus,Printer,Pencil,Wallet,RefreshCw} from 'lucide-react';
import {useAuth} from '../../auth/AuthProvider';
import {useQuery} from '../../hooks/useQuery';
import {useMutation} from '../../hooks/useMutation';
import {Button,Field,Input,PageHeader,Panel,QueryState,ErrorState,IconButton} from '../../reusable/UI';
import RecordEditor from '../../reusable/RecordEditor';
import {ConfirmModal} from '../../reusable/Modal';
import {invoices,detail,recordPayment,markInvoiceSent} from '../../services/sales';
import {get,patch,post} from '../../services/helpers';
import {Choice,Directory,currencies,linkStyle,Section} from './SalesUI';
import EstimateEditor from './EstimateEditor';
import {Document,date} from './SalesDocument';
import {money} from './pricing';
import {invoiceNo,today,methods,summary,status} from './invoiceMath';

const frequencies=[
  {label:'Weekly',value:'WEEKLY'},
  {label:'Monthly',value:'MONTHLY'},
  {label:'Quarterly',value:'QUARTERLY'},
  {label:'Yearly',value:'YEARLY'}
];

function ScheduleEditor({row,close,saved}){
  return <RecordEditor title={'Make recurring · '+invoiceNo(row.number)}
    description="Each run creates a draft using this invoice’s details and payment terms. No email is sent automatically."
    initial={{frequency:'MONTHLY',firstDate:today()}} onClose={close} onDone={saved}
    onSave={form=>post(`/sales/invoices/${row.id}/schedule`,form)}
    saveLabel="Create schedule" message="Invoice schedule created"
    render={(form,set)=><>
      <Field label="Repeat" required>
        <Choice values={frequencies.map(item=>item.label)} value={frequencies.find(item=>item.value===form.frequency)?.label}
          onChange={event=>set('frequency',frequencies.find(item=>item.label===event.target.value).value)}/>
      </Field>
      <Field label="First draft date (GST)" required>
        <Input required type="date" min={today()} value={form.firstDate} onChange={event=>set('firstDate',event.target.value)}/>
      </Field>
    </>}/>;
}

function InvoiceSchedules({back,openInvoice,canUpdate}){
  const query=useQuery(signal=>get('/sales/invoice-schedules',undefined,signal),'invoice-schedules',true,30000);
  const mutation=useMutation();
  const [resuming,setResuming]=useState(null);
  const columns=[
    {key:'source',label:'Source invoice',render:row=>row.sourceInvoiceId
      ?<button type="button" className={linkStyle} onClick={()=>openInvoice(row.sourceInvoiceId)}>{invoiceNo(row.sourceNumber)}</button>
      :invoiceNo(row.sourceNumber)},
    {key:'customer',label:'Customer'},
    {key:'amount',label:'Draft amount',render:row=>money(row.currency,row.amount)},
    {key:'frequency',label:'Frequency',render:row=>frequencies.find(option=>option.value===row.frequency)?.label||row.frequency},
    {key:'nextDate',label:'Next draft (GST)',render:row=>date(row.nextDate)},
    {key:'active',label:'Status',render:row=>row.active?'Active':'Paused'}
  ];
  function toggle(row){return mutation.run(
    ()=>patch(`/sales/invoice-schedules/${row.id}`,{active:!row.active}),
    ()=>{setResuming(null);query.reload();},row.active?'Schedule paused':'Schedule resumed'
  );}
  return <>
    <PageHeader eyebrow="Sales" title="Recurring invoices" description="Manage schedules that generate invoice drafts. To create a schedule, open an invoice and select Make recurring.">
      <Button variant="secondary" icon={ArrowLeft} onClick={back}>All invoices</Button>
      <IconButton title="Refresh schedules" icon={RefreshCw} onClick={query.reload}/>
    </PageHeader>
    {!resuming&&mutation.error&&<ErrorState error={mutation.error}/>}
    <Directory query={query} columns={columns} empty="No recurring invoices yet"
      placeholder="Search customer or invoice"
      filter={(row,term)=>[row.customer,invoiceNo(row.sourceNumber)].join(' ').toLowerCase().includes(term)}
      actions={row=>canUpdate&&<Button variant="secondary" disabled={mutation.busy}
        onClick={()=>{if(row.active)toggle(row);else{mutation.clear();setResuming(row);}}}>{row.active?'Pause':'Resume'}</Button>}/>
    {resuming&&<ConfirmModal title="Resume invoice schedule?"
      detail="Any missed dates will generate drafts after the schedule resumes." confirmText="Resume"
      busy={mutation.busy} error={mutation.error} onClose={()=>setResuming(null)} onConfirm={()=>toggle(resuming)}/>}
  </>;
}

const colors={
  DRAFT:'bg-slate-100 text-slate-600', SENT:'bg-blue-50 text-blue-800',
  PARTIAL:'bg-amber-50 text-amber-800', OVERDUE:'bg-rose-50 text-rose-800', PAID:'bg-brand-50 text-brand-800'
};
function Badge({value}){
  return <span className={'inline-flex rounded-full px-2.5 py-1 text-xs font-semibold '+colors[value]}>
    {value[0]+value.slice(1).toLowerCase()}
  </span>;
}

function Receivables({rows}){
  const [chosen,choose]=useState('');
  const currency=chosen||rows[0]?.currency||'AED';
  const s=summary(rows,currency);
  return <Panel className="p-4 sm:p-5">
    <div className="flex items-center justify-between gap-3">
      <div><h2 className="font-semibold text-ink">Payment summary</h2>
        <p className="text-xs text-slate-500">All issued invoices in {currency} · Drafts excluded</p></div>
      <Choice values={currencies} value={currency} aria-label="Summary currency" onChange={e=>choose(e.target.value)}/>
    </div>
    <dl className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-5">
      {[['Outstanding',s.outstanding],['Due today',s.due],['Next 30 days',s.soon],['Overdue',s.late],['Average days to pay',s.average]].map(([key,value],index)=>{
        const Icon=[Banknote,CalendarClock,CalendarRange,AlarmClock,Hourglass][index];
        return <div key={key} className={'relative rounded-xl p-3 pr-10 '+(index===0?'col-span-2 bg-brand-900 text-white lg:col-span-1':'bg-slate-50')}>
          <dt className="text-xs font-medium opacity-80">{key}
            <Icon aria-hidden size={20} className="absolute right-3 top-1/2 -translate-y-1/2"/>
          </dt>
          <dd className={'mt-1 break-words text-base font-bold tabular-nums '+(index===3&&value!=='0.00'?'text-rose-600':'')}>
            {index===4?value??'—':money(currency,value)}
          </dd>
        </div>})}
    </dl>
  </Panel>;
}

function Payment({row,close,saved}){
  const currency=row.document.currency;
  return <RecordEditor title={'Record payment · '+invoiceNo(row.number)}
    description={'Balance due '+money(currency,row.balance)+'. This records money already received.'}
    initial={{amount:row.balance,date:today(),method:row.mode||methods[0],reference:''}}
    onClose={close} onDone={saved} onSave={p=>recordPayment(row,p)} saveLabel="Record payment" message="Payment recorded"
    render={(p,set)=><>
      <Field label={'Amount received · '+currency} required>
        <Input required type="number" min="0.01" max={row.balance} step="0.01" value={p.amount} onChange={e=>set('amount',e.target.value)}/>
      </Field>
      <Field label="Payment date" required><Input required type="date" min={row.document.date} max={today()} value={p.date} onChange={e=>set('date',e.target.value)}/></Field>
      <Field label="Method"><Choice values={methods} value={p.method} onChange={e=>set('method',e.target.value)}/></Field>
      <Field label="Reference"><Input maxLength={120} value={p.reference} onChange={e=>set('reference',e.target.value)}/></Field>
    </>}/>;
}

export default function Invoices(){
  const {can}=useAuth();
  const [params,setParams]=useSearchParams();
  const id=params.get('id');
  const schedules=params.get('view')==='recurring';
  const [editor,edit]=useState(null);
  const [filter,select]=useState('All');
  const [dialog,setDialog]=useState(null);
  const sent=useMutation();
  const q=useQuery(invoices,'invoices');
  const current=useQuery(signal=>detail('invoices',id,signal),'invoice:'+id,!!id);
  const row=current.data;
  const update=can('SALES_DOCUMENTS:UPDATE');
  const create=can('SALES_DOCUMENTS:CREATE');
  function show(next){
    setDialog(null);
    edit(null);
    setParams(next?{id:next}:{});
  }
  function reload(){
    setDialog(null);
    q.reload();
    current.reload();
  }
  const [pending,requestEdit]=useState(null);
  const editingRow=useQuery(signal=>detail('invoices',pending,signal),'edit:'+pending,!!pending);
  if(schedules)return <InvoiceSchedules back={()=>show(null)} openInvoice={show} canUpdate={update}/>;
  if(editor&&editor.id===id)return <EstimateEditor invoice row={editor.row} onClose={()=>edit(null)}
    onDone={next=>{show(next);reload()}}/>;
  if(pending)return <><Button variant="secondary" onClick={()=>requestEdit(null)}>Back to list</Button><QueryState query={editingRow}>{editingRow.data&&<EstimateEditor invoice row={editingRow.data} onClose={()=>requestEdit(null)} onDone={next=>{requestEdit(null);show(next);q.reload()}}/>}</QueryState></>;
  const columns=[
    {key:'number',label:'Invoice',render:r=><button className={linkStyle} onClick={()=>show(r.id)}>{invoiceNo(r.number)}</button>},
    {key:'date',label:'Issued',render:r=>date(r.date)},
    {key:'reference',label:'Order no.',render:r=>r.reference||'—'},
    {key:'customer',label:'Customer',render:r=><button className={linkStyle} onClick={()=>show(r.id)}>{r.customer}</button>},
    {key:'due',label:'Due date',render:r=>date(r.due)},
    ...['amount','balance'].map(k=>({key:k,label:k==='amount'?'Amount':'Balance',className:'text-right',
      cellClass:'text-right tabular-nums',render:r=>money(r.currency,r[k])})),
    {key:'status',label:'Status',render:r=><Badge value={status(r)}/>}
  ];
  if(!id)return <>
    <PageHeader eyebrow="Sales" title="Invoices" description="Create an invoice here or convert an existing estimate.">
      <IconButton title="Refresh invoices" icon={RefreshCw} onClick={q.reload}/>
      <Button variant="secondary" icon={CalendarClock} onClick={()=>setParams({view:'recurring'})}>Recurring invoices</Button>
      {create&&<Button icon={Plus} onClick={()=>edit({id:null})}>New invoice</Button>}
    </PageHeader>
    {q.data&&!q.error&&<Receivables rows={q.data}/>}
    <Directory bulkDelete={can('SALES_DOCUMENTS:DELETE')?salesBulkDelete('invoices',r=>invoiceNo(r.number)):undefined} actions={r=><Actions kind="invoices" row={r} label={invoiceNo(r.number)} view={()=>show(r.id)} edit={()=>requestEdit(r.id)} removed={q.reload}/>} query={q} columns={columns} placeholder="Search customer, invoice or order" empty="No invoices yet"
      filter={(r,s)=>(filter==='All'||status(r)===filter.toUpperCase())&&[r.customer,r.reference,invoiceNo(r.number)].join(' ').toLowerCase().includes(s)}
      extra={<Choice aria-label="Invoice status" values={['All','Draft','Sent','Partial','Overdue','Paid']} value={filter} onChange={e=>select(e.target.value)}/>}/>
  </>;
  return <>
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="secondary" icon={ArrowLeft} onClick={()=>show(null)}>All invoices</Button>
      {row&&<>
        <Badge value={status(row)}/><span className="flex-1"/>
        {!row.sent&&update&&<Button variant="secondary" icon={Pencil} onClick={()=>edit({row,id})}>Edit</Button>}
        {create&&<Button variant="secondary" icon={CalendarClock} onClick={()=>setDialog('recurring')}>Make recurring</Button>}
        <Actions kind="invoices" row={row} label={invoiceNo(row.number)} removed={()=>{show(null);q.reload()}}/>
        {update&&<SalesEmail key={row.id} row={row} invoice number={invoiceNo(row.number)} reload={reload}/>}
        <Button variant="secondary" icon={Printer} onClick={()=>window.print()}>Print / Save PDF</Button>
        {update&&!row.sent&&<Button onClick={()=>{sent.clear();setDialog('send')}}>Mark as sent</Button>}
        {update&&row.sent&&status(row)!=='PAID'&&<Button icon={Wallet} disabled={row.document.date>today()} onClick={()=>setDialog('pay')}>Record payment</Button>}
      </>}
    </div>
    <QueryState query={current}>{row&&<div className="grid items-start gap-4 xl:grid-cols-[19rem_minmax(0,1fr)]">
      <Navigator rows={q.data||[]} id={id} show={show} format={invoiceNo} kind="Invoices" status={r=><Badge value={status(r)}/>}/>
      <div className="min-w-0 space-y-3">
        {!row.company.name&&<p className="text-sm text-amber-700">Company details are missing. Complete Sales settings and save the draft again.</p>}
        <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-panel"><Document invoice row={row}/></div>
        {row.payments.length>0&&<Section title="Payments received">{row.payments.map(p=>
          <div className="flex flex-wrap justify-between gap-2 text-sm" key={p.id}>
            <span>{date(p.date)} · {p.method} {p.reference}</span><strong>{money(row.document.currency,p.amount)}</strong>
          </div>)}</Section>}
      </div>
      {createPortal(<div className="sales-print"><Document invoice row={row}/></div>,document.body)}
      {dialog==='send'&&<ConfirmModal title={'Mark '+invoiceNo(row.number)+' as sent?'}
        detail="This locks the invoice and adds it to outstanding receivables. No email will be sent."
        busy={sent.busy} error={sent.error} onClose={()=>setDialog(null)} confirmText="Mark as sent"
        onConfirm={()=>sent.run(()=>markInvoiceSent(row),reload,'Invoice marked as sent')}/>}
      {dialog==='pay'&&<Payment row={row} close={()=>setDialog(null)} saved={reload}/>}
      {dialog==='recurring'&&<ScheduleEditor row={row} close={()=>setDialog(null)} saved={()=>setParams({view:'recurring'})}/>}
    </div>}</QueryState>
  </>;
}
