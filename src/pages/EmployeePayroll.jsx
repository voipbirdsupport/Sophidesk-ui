import {useState} from 'react';
import {Check,ChevronLeft,ChevronRight,Plus,X} from 'lucide-react';
import {useAuth} from '../auth/AuthProvider';
import {useMutation} from '../hooks/useMutation';
import {useTableRows} from '../hooks/useTableRows';
import {useQuery} from '../hooks/useQuery';
import {get,post} from '../services/helpers';
import DataTable from '../reusable/DataTable';
import RecordEditor from '../reusable/RecordEditor';
import {Button,ErrorState,Field,IconButton,Input,PageHeader,Panel,QueryState,Select,Textarea,inputClass} from '../reusable/UI';
import {dubaiInput} from '../utils/format';

const path='/employee-payroll';
const today=()=>dubaiInput(Date.now()).slice(0,10);
const money=(value,currency)=>value==null?'—':new Intl.NumberFormat('en-AE',{
  style:'currency',currency,minimumFractionDigits:2,maximumFractionDigits:2
}).format(value);
const monthName=value=>new Intl.DateTimeFormat('en',{month:'short',year:'numeric',timeZone:'UTC'})
  .format(new Date(value.slice(0,7)+'-01T00:00:00Z'));
const leaveKinds={ANNUAL:'Annual leave',SICK:'Sick leave',UNPAID:'Unpaid leave',OTHER:'Other'};
const leaveTones={PENDING:'bg-amber-50 text-amber-800',APPROVED:'bg-emerald-50 text-emerald-800',REJECTED:'bg-red-50 text-red-800'};
const leaveColumns=[
  {key:'kind',label:'Leave type',render:row=>leaveKinds[row.kind]},
  {key:'startsOn',label:'From'},
  {key:'endsOn',label:'To'},
  {key:'note',label:'Reason',cellClass:'max-w-xs',render:row=>row.note||'—'},
  {key:'status',label:'Status',render:row=><span className={`rounded-full px-2 py-1 text-xs font-semibold ${leaveTones[row.status]}`}>
    {row.status[0]+row.status.slice(1).toLowerCase()}
  </span>},
];
const colors=['#123667','#158078','#3b63b5','#a15d16','#7161a8','#4a7282','#a14465','#566622','#35498b','#16679b','#875427','#5b4a95'];

function Earnings({rows}){
  const groups=new Map();
  for(const row of rows){
    if(!groups.has(row.currency))groups.set(row.currency,[]);
    groups.get(row.currency).push(row);
  }
  return <Panel className="space-y-4 p-4 sm:p-5">
    <h2 className="font-semibold">My earnings by month</h2>
    {!rows.length&&<p className="text-sm text-slate-500">Your recorded salary payments will appear here.</p>}
    {[...groups].map(([currency,payments])=>{
      const total=payments.reduce((sum,row)=>sum+Number(row.amount),0);
      let percent=0;
      const segments=payments.map((row,index)=>{
        const start=percent;
        percent+=total?Number(row.amount)/total*100:0;
        return `${colors[index%colors.length]} ${start}% ${percent}%`;
      });
      return <div key={currency} className="grid gap-4 rounded-xl border border-slate-200 p-4 sm:grid-cols-[10rem_minmax(0,1fr)] sm:items-start">
        <div className="mx-auto aspect-square w-32 shrink-0 rounded-full sm:w-40" aria-hidden="true"
          style={{background:total?`conic-gradient(${segments.join(',')})`:'#e2e8f0'}}/>
        <div>
          <p className="mb-2 text-sm font-semibold">Total received {money(total,currency)}</p>
          <ul className="divide-y divide-slate-100">
            {payments.map((row,index)=><li key={row.period} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2 text-sm">
              <span className="inline-flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{backgroundColor:colors[index%colors.length]}}/>
                {monthName(row.period)}
              </span>
              <span className="tabular-nums">{money(row.amount,currency)}</span>
              <span className="text-xs text-slate-500">Paid {row.paidOn}</span>
            </li>)}
          </ul>
        </div>
      </div>;
    })}
  </Panel>;
}

function LeaveEditor({close,saved}){
  return <RecordEditor title="Request leave" initial={{kind:'ANNUAL',startsOn:today(),endsOn:today(),note:''}}
    onClose={close} onDone={saved} saveLabel="Submit request" message="Leave request sent to Super Admins"
    onSave={form=>post(`${path}/leave`,form)}
    render={(form,set)=><>
      <Field label="Leave type" required>
        <Select value={form.kind} onChange={event=>set('kind',event.target.value)}
          options={Object.entries(leaveKinds).map(([value,label])=>({value,label}))}/>
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="From" required><Input type="date" required value={form.startsOn}
          onChange={event=>set('startsOn',event.target.value)}/></Field>
        <Field label="To" required><Input type="date" required min={form.startsOn} value={form.endsOn}
          onChange={event=>set('endsOn',event.target.value)}/></Field>
      </div>
      <Field label="Reason" required><Textarea required rows={3} maxLength={500} value={form.note} onChange={event=>set('note',event.target.value)}/></Field>
    </>}/>;
}

function TableSearch({table,placeholder}){
  return <div className="w-full sm:max-w-xs">
    <Input type="search" aria-label={placeholder} placeholder={placeholder}
      value={table.search} onChange={event=>table.setSearch(event.target.value)}/>
  </div>;
}

const leaveSearch=row=>[row.name,leaveKinds[row.kind],row.status,row.note,row.startsOn,row.endsOn].join(' ');

function MyWorkspace({view}){
  const {user}=useAuth();
  const query=useQuery(signal=>get(`${path}/me`,undefined,signal),`payroll-self:${user.id}`,true,30000);
  const [open,setOpen]=useState(false);
  const table=useTableRows(query.data?.leave||[],leaveSearch);
  return <QueryState query={query}>
    {query.data?.linked?<div className="space-y-4">
      {view==='myLeave'&&<DataTable rows={table.rows} pager={table.pager} pageInfo={table.pageInfo} columns={leaveColumns}
        toolbar={<div className="flex w-full flex-wrap items-center justify-between gap-3">
          <TableSearch table={table} placeholder="Search my leave requests"/>
          <Button icon={Plus} onClick={()=>setOpen(true)}>Request leave</Button>
        </div>}
        emptyTitle="No leave requests" emptyDetail="Your requests and approval status will appear here."/>}
      {view==='myPayroll'&&<Earnings rows={query.data.earnings}/>}
    </div>:<Panel className="p-4 text-sm text-slate-600">Ask a Super Admin to link your employee record.</Panel>}
    {open&&<LeaveEditor close={()=>setOpen(false)} saved={query.reload}/>}
  </QueryState>;
}

function LeaveApprovals({query,onReview}){
  const mutation=useMutation();
  const table=useTableRows(query.data||[],leaveSearch);
  function review(row,approved){
    mutation.run(()=>post(`${path}/leave/${row.id}/review`,{approved}),()=>{
      onReview();
    },approved?'Leave approved':'Leave rejected');
  }
  return <div className="space-y-3">
    {mutation.error&&<ErrorState error={mutation.error} onRetry={query.reload}/>}
    <DataTable query={query} rows={table.rows} pager={table.pager} pageInfo={table.pageInfo} columns={[{key:'name',label:'Employee'},...leaveColumns]}
      toolbar={<TableSearch table={table} placeholder="Search leave requests"/>}
      emptyTitle="No leave requests" emptyDetail="Employee requests will appear here."
      actions={row=>row.status==='PENDING'&&<>
        <Button aria-label="Approve leave" title="Approve leave" icon={Check} variant="secondary"
          className="!border-emerald-300 !bg-emerald-50 !px-2 !text-emerald-800" disabled={mutation.busy} onClick={()=>review(row,true)}/>
        <Button aria-label="Reject leave" title="Reject leave" icon={X} variant="secondary"
          className="!border-red-300 !bg-red-50 !px-2 !text-red-800" disabled={mutation.busy} onClick={()=>review(row,false)}/>
      </>}/>
  </div>;
}

const payColumns=[
  {key:'name',label:'Employee',render:row=><strong>{row.name}</strong>},
  {key:'baseSalary',label:'Current base',render:row=>money(row.baseSalary,row.baseCurrency||row.currency)},
  {key:'approvedDays',label:'Approved leave days'},
  {key:'unpaidDays',label:'Unpaid leave days'},
  {key:'paidOn',label:'Paid on',render:row=>row.paidOn||'—'},
  {key:'status',label:'Status',render:row=>row.paidOn?'Paid':row.amount!=null?'Draft':'Pending'},
];

const validAmount=amount=>/^\d{1,14}(?:\.\d{1,2})?$/.test(amount);

function totalsByCurrency(rows,amountFor){
  const totals=new Map();
  for(const row of rows){
    const amount=amountFor(row);
    if(amount==null)continue;
    totals.set(row.currency,(totals.get(row.currency)||0)+Math.round(Number(amount)*100));
  }
  return [...totals].map(([currency,cents])=>money(cents/100,currency)).join(' · ')||'—';
}

function PayrollMonth({month,onChange}){
  function shift(offset){
    const [year,number]=month.split('-').map(Number);
    const index=year*12+number-1+offset;
    onChange(`${Math.floor(index/12)}-${String(index%12+1).padStart(2,'0')}`);
  }
  return <div className="flex items-end gap-1">
    <IconButton icon={ChevronLeft} title="Previous payroll month" disabled={month==='1900-01'} onClick={()=>shift(-1)}/>
    <Field label="Payroll month"><Input type="month" min="1900-01" max="9998-12" value={month}
      onChange={event=>{const value=event.target.value;if(event.target.validity.valid&&value)onChange(value);}}/></Field>
    <IconButton icon={ChevronRight} title="Next payroll month" disabled={month==='9998-12'} onClick={()=>shift(1)}/>
  </div>;
}

function PayRun({query,month,setMonth}){
  const [edits,setEdits]=useState({});
  const [run,setRun]=useState(null);
  const future=month>today().slice(0,7);
  const rows=query.data||[];
  const table=useTableRows(rows,row=>[row.name,row.currency,row.paidOn?'paid':row.amount!=null?'draft':'pending'].join(' '));
  const paid=rows.filter(row=>row.paidOn);
  const pending=rows.filter(row=>!row.paidOn);
  const amountFor=row=>String(edits[row.id]??row.amount??row.baseSalary??'');
  const incomplete=pending.filter(row=>!validAmount(amountFor(row))).length;
  const pendingTotal=totalsByCurrency(pending,row=>validAmount(amountFor(row))?amountFor(row):null);
  const extraTotal=totalsByCurrency(pending,row=>{
    const amount=amountFor(row);
    if(!validAmount(amount)||row.baseSalary==null||(row.baseCurrency&&row.baseCurrency!==row.currency))return null;
    return Math.max(0,Number(amount)-Number(row.baseSalary));
  });
  const columns=[...payColumns.slice(0,4),{key:'amount',label:'Run amount',render:row=>row.paidOn
    ?money(row.amount,row.currency)
    :future?money(row.amount??row.baseSalary,row.currency)
    :<div className="flex w-full max-w-40 items-center gap-2">
      <Input type="number" inputMode="decimal" min="0" max="99999999999999.99" step="0.01"
        aria-label={`Run amount for ${row.name} (${row.currency})`} aria-invalid={!validAmount(amountFor(row))}
        className={`${inputClass} text-right tabular-nums`} placeholder="Amount" value={amountFor(row)}
        onChange={event=>{const value=event.target.value;setEdits(current=>({...current,[row.id]:value}));}}/>
      <span aria-hidden="true" className="shrink-0 text-xs font-medium text-slate-500">{row.currency}</span>
    </div>},...payColumns.slice(4)];
  function prepareRun(){
    setRun({total:pendingTotal,rows:pending.map(row=>({
      employeeId:row.id,amount:amountFor(row),version:row.version,employeeVersion:row.employeeVersion
    }))});
  }
  return <div className="space-y-3">
    <Panel className="space-y-3 p-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-semibold">Monthly salary run</h2>
          <p className="text-sm text-slate-500">Review the run amounts and approved leave before recording payments.</p>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <PayrollMonth month={month} onChange={setMonth}/>
          <Button icon={Check} className="!border-emerald-700 !bg-emerald-700 !text-white hover:!bg-emerald-800"
            disabled={future||query.loading||!!query.error||!pending.length||incomplete>0} onClick={prepareRun}>Run Pay</Button>
        </div>
      </div>
      {future&&<p role="status" className="text-sm text-slate-600">Future payroll preview. Run Pay becomes available when this month starts.</p>}
      {!future&&incomplete>0&&<p role="status" className="text-sm text-amber-800">Enter a valid run amount for {incomplete} pending {incomplete===1?'employee':'employees'}.</p>}
    </Panel>
    {query.data&&<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {[
        ['Employees',rows.length],
        ['Total paid',totalsByCurrency(paid,row=>row.amount),`${paid.length} payments recorded`],
        ['Pending pay',pendingTotal,`${pending.length} employees pending`],
        ['Extra pending pay',extraTotal,'Amount above current base salary'],
      ].map(([label,value,detail])=><Panel key={label} className="min-w-0 p-4">
        <p className="text-sm text-slate-500">{label}</p>
        <strong className="break-words text-xl tabular-nums">{value}</strong>
        {detail&&<p className="text-xs text-slate-500">{detail}</p>}
      </Panel>)}
    </div>}
    <DataTable query={query} rows={table.rows} pager={table.pager} pageInfo={table.pageInfo} columns={columns}
      toolbar={<TableSearch table={table} placeholder="Search employees or pay status"/>}
      emptyTitle="No employees for this month" emptyDetail="Choose another payroll month."/>
    {run&&<RecordEditor title={`Run Pay · ${monthName(month)}`}
      description={`Record ${run.total} as paid for ${run.rows.length} employees. Confirm only after the payments have been made externally.`}
      initial={{paidOn:today()}} onClose={()=>setRun(null)} saveLabel="Record payments" message="Payroll run recorded"
      onSave={form=>post(`${path}/run?month=${month}`,{paidOn:form.paidOn,rows:run.rows})}
      onDone={()=>{setEdits({});query.reload();}}
      render={(form,set)=><Field label="Actual payment date (GST)" required>
        <Input type="date" max={today()} required value={form.paidOn} onChange={event=>set('paidOn',event.target.value)}/>
      </Field>}/>}
  </div>;
}

const headings={
  pay:['Payroll','Review monthly salary amounts and record payments.'],
  leave:['Leave','Review employee leave requests.'],
  myPayroll:['My Payroll','View your recorded monthly earnings.'],
  myLeave:['My Leave','Apply for leave and check your requests.'],
};

export default function EmployeePayroll({view}){
  const {admin,user}=useAuth();
  const current=view||(admin?'pay':'myLeave');
  const [month,setMonth]=useState(()=>today().slice(0,7));
  const payroll=useQuery(signal=>get(`${path}/run`,{month},signal),`payroll:${user.id}:${month}`,admin&&current==='pay');
  const leave=useQuery(signal=>get(`${path}/leave`,undefined,signal),`payroll-leave:${user.id}`,admin&&current==='leave',30000);
  const [title,description]=headings[current];
  return <div className="space-y-4">
    <PageHeader title={title} description={description}/>
    {admin&&current==='pay'&&<PayRun key={month} query={payroll} month={month} setMonth={setMonth}/>}
    {admin&&current==='leave'&&<LeaveApprovals query={leave} onReview={leave.reload}/>}
    {(current==='myPayroll'||current==='myLeave')&&<MyWorkspace key={current} view={current}/>}
  </div>;
}
