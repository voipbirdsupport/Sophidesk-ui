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
import {Choice,Directory,currencies,linkStyle,Section} from './SalesUI';
import EstimateEditor from './EstimateEditor';
import {Document,date} from './SalesDocument';
import {money} from './pricing';
import {invoiceNo,today,methods,summary,status} from './invoiceMath';

const colors={
  DRAFT:'bg-slate-100 text-slate-600', SENT:'bg-blue-50 text-blue-800',
  PARTIAL:'bg-amber-50 text-amber-800', OVERDUE:'bg-rose-50 text-rose-800', PAID:'bg-emerald-50 text-emerald-800'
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
      {[['Outstanding',s.outstanding],['Due today',s.due],['Next 30 days',s.soon],['Overdue',s.late],['Average days to pay',s.average]].map(([key,value],index)=>
        <div key={key} className={'rounded-xl p-3 '+(index===0?'col-span-2 bg-brand-900 text-white lg:col-span-1':'bg-slate-50')}>
          <dt className="text-xs font-medium opacity-80">{key}</dt>
          <dd className={'mt-1 break-words text-base font-bold tabular-nums '+(index===3&&value!=='0.00'?'text-rose-600':'')}>
            {index===4?value??'—':money(currency,value)}
          </dd>
        </div>)}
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
  if(editor&&editor.id===id)return <EstimateEditor invoice row={editor.row} onClose={()=>edit(null)}
    onDone={next=>{show(next);reload()}}/>;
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
      {create&&<Button icon={Plus} onClick={()=>edit({id:null})}>New invoice</Button>}
    </PageHeader>
    {q.data&&!q.error&&<Receivables rows={q.data}/>}
    <Directory query={q} columns={columns} placeholder="Search customer, invoice or order" empty="No invoices yet"
      filter={(r,s)=>(filter==='All'||status(r)===filter.toUpperCase())&&[r.customer,r.reference,invoiceNo(r.number)].join(' ').toLowerCase().includes(s)}
      extra={<Choice aria-label="Invoice status" values={['All','Draft','Sent','Partial','Overdue','Paid']} value={filter} onChange={e=>select(e.target.value)}/>}/>
  </>;
  return <>
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="secondary" icon={ArrowLeft} onClick={()=>show(null)}>All invoices</Button>
      {row&&<>
        <Badge value={status(row)}/><span className="flex-1"/>
        {!row.sent&&update&&<Button variant="secondary" icon={Pencil} onClick={()=>edit({row,id})}>Edit</Button>}
        {update&&<SalesEmail key={row.id} row={row} invoice number={invoiceNo(row.number)} reload={reload}/>}
        <Button variant="secondary" icon={Printer} onClick={()=>window.print()}>Print / Save PDF</Button>
        {update&&!row.sent&&<Button onClick={()=>{sent.clear();setDialog('send')}}>Mark as sent</Button>}
        {update&&row.sent&&status(row)!=='PAID'&&<Button icon={Wallet} disabled={row.document.date>today()} onClick={()=>setDialog('pay')}>Record payment</Button>}
      </>}
    </div>
    <QueryState query={current}>{row&&<div className="grid items-start gap-4 xl:grid-cols-[16rem_minmax(0,1fr)]">
      <aside className="hidden max-h-[78vh] overflow-auto rounded-xl border border-slate-200 bg-white xl:block">
        {q.data?.map(r=><button key={r.id} onClick={()=>show(r.id)} aria-current={id===r.id}
          className={'block w-full border-b border-slate-100 p-4 text-left text-xs hover:bg-slate-50 '+(id===r.id?'bg-brand-50 border-l-4 border-l-brand-700':'')}>
          <strong className="block truncate text-sm">{r.customer}</strong>
          <span className="my-2 block text-slate-500">{invoiceNo(r.number)} · {date(r.date)}</span>
          <span className="flex flex-wrap items-center justify-between gap-1"><Badge value={status(r)}/>{money(r.currency,r.amount)}</span>
        </button>)}
      </aside>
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
    </div>}</QueryState>
  </>;
}
