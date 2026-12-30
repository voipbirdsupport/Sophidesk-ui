import {useState} from 'react';
import {CheckCheck,ChevronLeft,ChevronRight,Eye,Plus,RefreshCw} from 'lucide-react';
import {Link,useSearchParams} from 'react-router-dom';
import {useAuth} from '../auth/AuthProvider';
import {get,patch,post} from '../services/helpers';
import {reminders,tasks,tickets} from '../services/ticketService';
import {usePage,useQuery} from '../hooks/useQuery';
import {useMutation} from '../hooks/useMutation';
import {Button,ErrorState,Field,IconButton,Input,PageHeader,Panel,Select,StatusBadge} from '../reusable/UI';
import DataTable from '../reusable/DataTable';
import RecordEditor from '../reusable/RecordEditor';
import {dateTime,dubaiInput,shortId,utcInstant} from '../utils/format';
import {assigneeLabel,departmentLabel} from '../utils/recordNames';

const weekdays=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const months=Array.from({length:12},(_,index)=>new Intl.DateTimeFormat('en',{month:'long',timeZone:'UTC'}).format(new Date(Date.UTC(2020,index,1))));
const dateKey=date=>date.toISOString().slice(0,10);
const monthKey=(year,month)=>dateKey(new Date(Date.UTC(year,month,1))).slice(0,7);
const todayGST=()=>dubaiInput(Date.now()).slice(0,10);
const ticketPath=id=>`/tickets/${id}?tab=tasks`;

const columns=[
  {key:'title',label:'Reminder / task',render:r=>r.ticketId?<Link to={ticketPath(r.ticketId)} className="block max-w-xs font-semibold text-ink hover:text-brand-700"><span className="break-words">{r.title}</span><span className="mt-1 block text-xs font-normal text-slate-500">Ticket {shortId(r.ticketId)}</span></Link>:<strong className="break-words">{r.title}</strong>},
  {key:'priority',label:'Priority',render:r=><StatusBadge value={r.priority}/>},
  {key:'due',label:'State',render:r=><StatusBadge value={r.overdue?'OVERDUE':new Date(r.reminderAt).getTime()<=Date.now()?'OPEN':'UPCOMING'}/>},
  {key:'departmentId',label:'Department',render:departmentLabel},
  {key:'assignedUserId',label:'Assignee',render:assigneeLabel},
  {key:'reminderAt',label:'Reminder (GST)',render:r=>dateTime(r.reminderAt)},
  {key:'dueAt',label:'Due (GST)',render:r=>dateTime(r.dueAt)},
];

async function loadCounts(month,signal){
  try{
    return await get('/task-reminders/calendar',{month},signal);
  }catch(error){
    if(error.response?.status!==404)throw error;
    // Frontend and backend can deploy independently.
    const [year,index]=month.split('-').map(Number);
    const params={from:month+'-01',to:dateKey(new Date(Date.UTC(year,index,0))),dueOnly:false,size:100};
    const counts=new Map();
    for(let page=0;;page++){
      const result=await reminders.list({...params,page},signal);
      for(const item of result.content){
        const day=dubaiInput(item.reminderAt).slice(0,10);
        if(day.startsWith(month+'-'))counts.set(day,(counts.get(day)||0)+1);
      }
      if(page+1>=result.totalPages)break;
    }
    return [...counts].map(([date,count])=>({date,count}));
  }
}

function Calendar({month,today,selected,counts,onMonth,onDay,onToday}){
  const [year,number]=month.split('-').map(Number);
  const offset=new Date(Date.UTC(year,number-1,1)).getUTCDay();
  const last=new Date(Date.UTC(year,number,0)).getUTCDate();
  const cells=Array.from({length:Math.ceil((offset+last)/7)*7},(_,i)=>i-offset+1);
  const byDate=new Map((counts||[]).map(item=>[item.date,item.count]));
  return <Panel className="w-full overflow-hidden">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4">
      <h2 className="font-semibold text-ink">Reminder calendar <span className="ml-2 text-xs font-normal text-slate-500">GST</span></h2>
      <div className="flex flex-wrap items-center gap-2">
        <IconButton icon={ChevronLeft} title="Previous month" disabled={month==='1900-01'} onClick={()=>onMonth(monthKey(year,number-2))}/>
        <Select aria-label="Calendar month" options={months.map((label,index)=>({label,value:String(index+1)}))} value={String(number)} onChange={e=>onMonth(monthKey(year,Number(e.target.value)-1))}/>
        <Input aria-label="Calendar year" className="w-24" key={year} type="number" min={1900} max={9998} defaultValue={year} onBlur={e=>{const value=Number(e.target.value);if(Number.isInteger(value)&&value>=1900&&value<=9998)onMonth(monthKey(value,number-1));else e.target.value=year;}} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();}}/>
        <IconButton icon={ChevronRight} title="Next month" disabled={month==='9998-12'} onClick={()=>onMonth(monthKey(year,number))}/>
        <Button variant="secondary" onClick={onToday}>Today</Button>
      </div>
    </div>
    <div className="grid grid-cols-7 bg-slate-50 text-center text-xs font-semibold text-slate-600">
      {weekdays.map(day=><div key={day} className="px-1 py-2.5">{day}</div>)}
    </div>
    <div className="grid grid-cols-7 gap-px border-t border-slate-200 bg-slate-200">
      {cells.map(day=>{
        if(day<1||day>last)return <div key={day} aria-hidden="true" className="min-h-16 bg-slate-50 sm:min-h-24"/>;
        const date=month+'-'+String(day).padStart(2,'0');
        const count=byDate.get(date)||0;
        return <button type="button" key={date} aria-current={date===today?'date':undefined} aria-pressed={date===selected}
          aria-label={`${date}${count?`, ${count} reminder${count===1?'':'s'}`:''}`} onClick={()=>onDay(date)}
          className={`flex min-h-16 min-w-0 flex-col items-start gap-1 p-1 text-left focus-visible:z-10 focus-visible:outline focus-visible:outline-brand-700 sm:min-h-24 sm:p-2 ${date===selected?'bg-brand-50':'bg-white hover:bg-slate-50'}`}>
          <span className={`grid h-7 min-w-7 place-items-center rounded-full text-sm ${date===today?'bg-brand-900 font-semibold text-white':'text-ink'}`}>{day}</span>
          {count>0&&<span className="max-w-full truncate rounded bg-brand-50 px-1 text-xs font-semibold text-brand-900">{count}<span className="hidden lg:inline"> reminder{count===1?'':'s'}</span></span>}
        </button>;
      })}
    </div>
  </Panel>;
}

function ReminderEditor({date,user,admin,ticket,onClose,onDone}){
  const [page,setPage]=useState(0);
  const [selected,setSelected]=useState(ticket||null);
  const q=useQuery(signal=>tickets.list({range:'all',statusGroup:'ACTIVE',assignedUserId:admin?undefined:user.id,page,size:25},signal),`reminder-ticket-options:${user.id}:${page}`);
  const rows=q.data?.content||[];
  const options=selected&&!rows.some(ticket=>ticket.id===selected.id)?[selected,...rows]:rows;
  const current=dubaiInput(Date.now()+15*60000);
  return <RecordEditor title="Add reminder" description="Schedule a personal reminder or attach it to an active ticket. Times are in GST."
    initial={{ticketId:ticket?.id||'',title:'',at:date===current.slice(0,10)?current:date+'T09:00'}}
    saveLabel="Add reminder" message="Reminder added" onClose={onClose} onDone={onDone}
    onSave={form=>{
      const title=form.title.trim();
      if(!title)throw new Error('Enter a reminder title.');
      if(!form.ticketId)return post('/task-reminders',{title,remindAt:utcInstant(form.at)});
      return tasks.create(form.ticketId,{title,assignedUserId:admin?(selected.assignedUserId||null):user.id,remindAt:utcInstant(form.at)});
    }}
    render={(form,set)=><>
      <Field label="Active ticket (optional)"><Select placeholder={q.loading?'Loading tickets…':'No ticket'} value={form.ticketId}
        options={options.map(ticket=>({value:ticket.id,label:`${shortId(ticket.id)} · ${ticket.subject}`}))}
        onChange={event=>{const id=event.target.value;set('ticketId',id);setSelected(options.find(ticket=>ticket.id===id)||null);}}/></Field>
      {(page>0||(q.data?.totalPages||0)>1)&&<div className="flex gap-2">
        <Button variant="secondary" disabled={page===0} onClick={()=>setPage(page-1)}>Previous tickets</Button>
        <Button variant="secondary" disabled={q.loading||page+1>=(q.data?.totalPages||0)} onClick={()=>setPage(page+1)}>More tickets</Button>
      </div>}
      {q.error&&<ErrorState error={q.error} onRetry={q.reload}/>}
      {!q.loading&&!q.error&&!rows.length&&<p className="text-sm text-slate-500">No active tickets are available for reminders.</p>}
      <Field label="Reminder title" required><Input required maxLength={250} value={form.title} onChange={e=>set('title',e.target.value)}/></Field>
      <Field label="Remind at (GST)" required><Input required type="datetime-local" value={form.at} onChange={e=>set('at',e.target.value)}/></Field>
    </>}/>;
}

export default function Reminders(){
  const {user,admin:superAdmin,can}=useAuth();
  const admin=superAdmin||user.authorities?.includes('ROLE_ADMIN');
  const [params,setParams]=useSearchParams();
  const ticketId=params.get('ticket');
  const ticket=useQuery(()=>tickets.get(ticketId),`reminder-ticket:${ticketId}`,!!ticketId);
  const pager=usePage();
  const today=todayGST();
  const [month,setMonth]=useState(()=>todayGST().slice(0,7));
  const [selected,setSelected]=useState('');
  const [mode,setMode]=useState('due');
  const [adding,setAdding]=useState('');
  const mutation=useMutation();
  const calendar=useQuery(signal=>loadCounts(month,signal),`reminder-calendar:${month}`,true,30000);
  const q=useQuery(signal=>reminders.list({
    dueOnly:mode==='due',...(selected?{from:selected,to:selected}:{range:'all'}),page:pager.page,size:pager.size,
  },signal),`reminders:${mode}:${selected}:${pager.page}:${pager.size}`,true,30000);
  const mayCreate=can('TICKETS:READ','TASKS:CREATE');
  function showDay(day){
    pager.reset();
    setMonth(day.slice(0,7));
    setSelected(day);
    setMode('day');
  }
  function changeMonth(value){
    if(value===month)return;
    setMonth(value);
    if(selected){setSelected('');setMode('all');pager.reset();}
  }
  function refresh(){q.reload();calendar.reload();}
  return <div className="w-full space-y-4">
    <PageHeader title="Task reminders" description="Schedule follow-ups and review what’s due.">
      <Button variant="secondary" icon={RefreshCw} onClick={refresh}>Refresh</Button>
      {mayCreate&&<Button icon={Plus} onClick={()=>setAdding(selected||today)}>Add reminder</Button>}
    </PageHeader>
    <Calendar month={month} today={today} selected={selected} counts={calendar.data} onMonth={changeMonth} onDay={day=>{showDay(day);if(ticket.data&&mayCreate)setAdding(day);}} onToday={()=>showDay(today)}/>
    {ticket.error&&<ErrorState error={ticket.error} onRetry={ticket.reload}/>}
    {ticket.data&&<Panel className="flex flex-wrap items-center justify-between gap-2 p-3">
      <p>Reminder for <strong>{ticket.data.subject}</strong>. Select a date on the calendar.</p>
      <Button variant="secondary" onClick={()=>setParams({})}>Clear ticket</Button>
    </Panel>}
    {calendar.error&&<ErrorState error={calendar.error} onRetry={calendar.reload}/>}
    {mutation.error&&<ErrorState error={mutation.error}/>}
    <DataTable query={q} pager={pager} rowKey="taskId" columns={columns}
      toolbar={<div className="flex w-full flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1">
          {[['due','Due now'],['all','All scheduled'],...(selected?[['day',selected]]:[])].map(([value,name])=><button key={value} type="button" aria-pressed={mode===value} onClick={()=>{pager.reset();setMode(value);if(value!=='day')setSelected('');}} className={`rounded-md px-3 py-2 text-xs font-semibold ${mode===value?'bg-white text-brand-700 shadow-sm':'text-slate-600'}`}>{name}</button>)}
        </div>
        {selected&&mayCreate&&<Button variant="secondary" icon={Plus} onClick={()=>setAdding(selected)}>Add on selected day</Button>}
      </div>}
      actions={r=><>{can('TASKS:UPDATE')&&(admin||!r.assignedUserId||r.assignedUserId===user.id)&&new Date(r.reminderAt).getTime()<=Date.now()&&
        <IconButton icon={CheckCheck} title="Acknowledge reminder" disabled={mutation.busy} onClick={()=>mutation.run(()=>r.ticketId?reminders.ack(r.ticketId,r.taskId,r.version):patch(`/task-reminders/${r.taskId}/acknowledge`),()=>{pager.reset();refresh();},'Reminder acknowledged')}/>}
        {r.ticketId&&<Link to={ticketPath(r.ticketId)} aria-label="Open task ticket" title="Open task ticket" className="inline-flex rounded-md p-2 text-slate-600 hover:bg-slate-100"><Eye size={16}/></Link>}
      </>}
      emptyTitle="No matching reminders" emptyDetail="Scheduled reminders appear here when available."/>
    {adding&&<ReminderEditor date={adding} user={user} admin={admin} ticket={ticket.data} onClose={()=>setAdding('')} onDone={task=>{showDay(dubaiInput(task.remindAt).slice(0,10)||adding);refresh();}}/>}
  </div>;
}
