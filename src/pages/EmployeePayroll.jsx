import {useState} from 'react';
import {Check,Plus,X} from 'lucide-react';
import {useAuth} from '../auth/AuthProvider';
import {useMutation} from '../hooks/useMutation';
import {useQuery} from '../hooks/useQuery';
import {get,post,put} from '../services/helpers';
import DataTable from '../reusable/DataTable';
import RecordEditor from '../reusable/RecordEditor';
import {Button,ErrorState,Field,Input,PageHeader,Panel,QueryState,Select,Textarea} from '../reusable/UI';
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
  {key:'note',label:'Note',cellClass:'max-w-xs',render:row=>row.note||'—'},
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
      <Field label="Note"><Textarea rows={3} maxLength={500} value={form.note} onChange={event=>set('note',event.target.value)}/></Field>
    </>}/>;
}

function MyWorkspace(){
  const {user}=useAuth();
  const query=useQuery(signal=>get(`${path}/me`,undefined,signal),`payroll-self:${user.id}`,true,30000);
  const [open,setOpen]=useState(false);
  return <QueryState query={query}>
    {query.data?.linked?<div className="space-y-4">
      <DataTable rows={query.data.leave} columns={leaveColumns}
        toolbar={<div className="flex w-full flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold">My leave requests</h2>
          <Button icon={Plus} onClick={()=>setOpen(true)}>Request leave</Button>
        </div>}
        emptyTitle="No leave requests" emptyDetail="Your requests and approval status will appear here."/>
      <Earnings rows={query.data.earnings}/>
    </div>:<Panel className="p-4 text-sm text-slate-600">Ask a Super Admin to link your employee record.</Panel>}
    {open&&<LeaveEditor close={()=>setOpen(false)} saved={query.reload}/>}
  </QueryState>;
}

function LeaveApprovals({query,onReview}){
  const mutation=useMutation();
  function review(row,approved){
    mutation.run(()=>post(`${path}/leave/${row.id}/review`,{approved}),()=>{
      onReview();
    },approved?'Leave approved':'Leave rejected');
  }
  return <div className="space-y-3">
    {mutation.error&&<ErrorState error={mutation.error} onRetry={query.reload}/>}
    <DataTable query={query} rows={query.data||[]} columns={[{key:'name',label:'Employee'},...leaveColumns]}
      toolbar={<h2 className="font-semibold">Leave approvals</h2>}
      emptyTitle="No leave requests" emptyDetail="Employee requests will appear here."
      actions={row=>row.status==='PENDING'&&<>
        <Button aria-label="Approve leave" title="Approve leave" icon={Check} variant="secondary"
          className="!border-emerald-300 !bg-emerald-50 !px-2 !text-emerald-800" disabled={mutation.busy} onClick={()=>review(row,true)}/>
        <Button aria-label="Reject leave" title="Reject leave" icon={X} variant="secondary"
          className="!border-red-300 !bg-red-50 !px-2 !text-red-800" disabled={mutation.busy} onClick={()=>review(row,false)}/>
      </>}/>
  </div>;
}

function PayEditor({row,month,close,saved}){
  return <RecordEditor title={`Payroll · ${row.name}`} description={`${monthName(month)} · ${row.approvedDays} approved leave days, including ${row.unpaidDays} unpaid days.`}
    initial={{amount:row.amount??row.baseSalary??'',paidOn:''}} onClose={close} onDone={saved}
    saveLabel="Save payroll" message="Payroll saved"
    onSave={form=>put(`${path}/run/${row.id}?month=${month}`,
      {amount:form.amount,paidOn:form.paidOn||null,version:row.version})}
    render={(form,set)=><>
      <Field label={`Monthly pay (${row.currency})`} required>
        <Input type="number" min="0" max="99999999999999.99" step="0.01" required value={form.amount}
          onChange={event=>set('amount',event.target.value)}/>
      </Field>
      <Field label="Paid on" hint="Enter the date you actually paid the employee, or leave it blank to save a draft.">
        <Input type="date" max={today()} value={form.paidOn} onChange={event=>set('paidOn',event.target.value)}/>
      </Field>
      {form.paidOn&&<p className="text-sm text-slate-600">Once recorded as paid, this entry is locked.</p>}
    </>}/>;
}

const payColumns=[
  {key:'name',label:'Employee',render:row=><strong>{row.name}</strong>},
  {key:'baseSalary',label:'Current base',render:row=>money(row.baseSalary,row.baseCurrency||row.currency)},
  {key:'approvedDays',label:'Approved leave days'},
  {key:'unpaidDays',label:'Unpaid leave days'},
  {key:'amount',label:'Run amount',render:row=>money(row.amount,row.currency)},
  {key:'paidOn',label:'Paid on',render:row=>row.paidOn||'—'},
  {key:'status',label:'Status',render:row=>row.paidOn?'Paid':row.amount!=null?'Draft':'Pending'},
];

function PayRun({query,month,setMonth}){
  const [editor,setEditor]=useState(null);
  const rows=query.data||[];
  const paid=rows.filter(row=>row.paidOn);
  const totals=new Map();
  for(const row of paid)totals.set(row.currency,(totals.get(row.currency)||0)+Number(row.amount));
  return <div className="space-y-3">
    <Panel className="flex flex-wrap items-end justify-between gap-3 p-4">
      <div>
        <h2 className="font-semibold">Monthly salary run</h2>
        <p className="text-sm text-slate-500">Approved leave is shown in calendar days. Set the final amount and record payments made outside Sophidesk.</p>
      </div>
      <Field label="Payroll month"><Input type="month" min="1900-01" max={today().slice(0,7)} value={month}
        onChange={event=>{if(event.target.value)setMonth(event.target.value);}}/></Field>
    </Panel>
    {query.data&&<div className="grid gap-3 sm:grid-cols-3">
      <Panel className="p-4"><p className="text-sm text-slate-500">Employees</p><strong className="text-xl tabular-nums">{rows.length}</strong></Panel>
      <Panel className="p-4"><p className="text-sm text-slate-500">Payments recorded</p><strong className="text-xl tabular-nums">{paid.length}</strong></Panel>
      <Panel className="p-4"><p className="text-sm text-slate-500">Total paid</p>
        <strong className="text-xl tabular-nums">{[...totals].map(([currency,total])=>money(total,currency)).join(' · ')||'—'}</strong>
      </Panel>
    </div>}
    <DataTable query={query} rows={rows} columns={payColumns}
      emptyTitle="No employees for this month" emptyDetail="Choose another payroll month."
      actions={row=>!row.paidOn&&<Button variant="secondary" onClick={()=>setEditor({row,month})}>Edit pay</Button>}/>
    {editor&&<PayEditor {...editor} close={()=>setEditor(null)} saved={query.reload}/>}
  </div>;
}

export default function EmployeePayroll(){
  const {admin,user}=useAuth();
  const [view,setView]=useState(admin?'pay':'self');
  const [month,setMonth]=useState(()=>today().slice(0,7));
  const payroll=useQuery(signal=>get(`${path}/run`,{month},signal),`payroll:${user.id}:${month}`,admin&&view==='pay');
  const leave=useQuery(signal=>get(`${path}/leave`,undefined,signal),`payroll-leave:${user.id}`,admin&&view==='leave',30000);
  return <div className="space-y-4">
    <PageHeader title="Leave and payroll" description={admin?'Review leave and record monthly salary payments.':'Request leave and view your monthly earnings.'}/>
    {admin&&<div className="flex flex-wrap gap-2" role="group" aria-label="Leave and payroll view">
      {[['pay','Salary run'],['leave','Leave approvals'],['self','My leave and earnings']].map(([key,label])=>
        <Button key={key} variant={view===key?'primary':'secondary'} aria-pressed={view===key} onClick={()=>setView(key)}>{label}</Button>)}
    </div>}
    {admin&&view==='pay'&&<PayRun query={payroll} month={month} setMonth={setMonth}/>}
    {admin&&view==='leave'&&<LeaveApprovals query={leave} onReview={()=>{leave.reload();payroll.reload();}}/>}
    {(!admin||view==='self')&&<MyWorkspace/>}
  </div>;
}
