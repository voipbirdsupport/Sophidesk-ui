import {useEffect,useState} from 'react';
import {Clock,RefreshCw,Settings} from 'lucide-react';
import {useAuth} from '../auth/AuthProvider';
import {useQuery} from '../hooks/useQuery';
import {useMutation} from '../hooks/useMutation';
import {get,post,put} from '../services/helpers';
import {Button,ErrorState,Field,Input,PageHeader,Panel,QueryState,Select} from '../reusable/UI';
import RecordEditor from '../reusable/RecordEditor';
import {dateTime,dubaiInput,label} from '../utils/format';

const today=()=>dubaiInput(Date.now()).slice(0,10);
const time=value=>value?.slice(0,5)||'—';
function duration(seconds){
  const total=Math.max(0,Math.floor(seconds));
  return `${Math.floor(total/3600)}h ${String(Math.floor(total%3600/60)).padStart(2,'0')}m ${String(total%60).padStart(2,'0')}s`;
}

function locate(){
  return new Promise((resolve,reject)=>{
    if(!navigator.geolocation){reject(new Error('Location is unavailable in this browser. Open Sophidesk over HTTPS.'));return;}
    navigator.geolocation.getCurrentPosition(({coords})=>resolve({
      latitude:coords.latitude,longitude:coords.longitude,accuracy:coords.accuracy
    }),error=>reject(new Error(error.code===1?'Allow location access for Sophidesk and try again.':'Could not get your location. Try again.')),
    {enableHighAccuracy:true,maximumAge:0,timeout:12000});
  });
}

function OfficeEditor({office,close,saved}){
  return <RecordEditor title="Office hours" description="Gulf Standard Time. An end time earlier than the start time means the office closes the next day."
    initial={{opensAt:time(office.opensAt),closesAt:time(office.closesAt)}} onClose={close} onDone={saved}
    onSave={form=>put('/attendance/office',form)}
    render={(form,set)=><div className="grid grid-cols-2 gap-3">
      <Field label="Office opens" required><Input required type="time" value={form.opensAt} onChange={e=>set('opensAt',e.target.value)}/></Field>
      <Field label="Office closes" required><Input required type="time" value={form.closesAt} onChange={e=>set('closesAt',e.target.value)}/></Field>
    </div>}/>;
}

function ClockPanel({data,reload}){
  const mutation=useMutation();
  const [fresh,setFresh]=useState(null);
  const [now,setNow]=useState(Date.now);
  const open=fresh||data.current;
  const onDuty=!!open&&!open.shift.endedAt;
  const onBreak=onDuty&&open.events.at(-1)?.action==='BREAK';
  useEffect(()=>{
    if(!onDuty)return;
    const timer=setInterval(()=>setNow(Date.now()),1000);
    return ()=>clearInterval(timer);
  },[onDuty]);
  useEffect(()=>setFresh(null),[data]);
  const breakSeconds=open?.events.reduce((state,event)=>{
    const at=new Date(event.at).getTime();
    if(event.action==='BREAK')return {...state,from:at};
    if(event.action==='RESUME'&&state.from!==null)return {seconds:state.seconds+Math.max(0,(at-state.from)/1000),from:null};
    return state;
  },{seconds:0,from:null});
  const elapsedBreak=onDuty&&breakSeconds?breakSeconds.seconds+(breakSeconds.from===null?0:Math.max(0,(now-breakSeconds.from)/1000)):open?.breakSeconds||0;
  const elapsedWork=onDuty?Math.max(0,(now-new Date(open.shift.startedAt).getTime())/1000-elapsedBreak):open?.workedSeconds||0;
  function act(action){
    mutation.run(async()=>post('/attendance/actions',{action,...await locate()}),result=>{setNow(Date.now());setFresh(result);reload();},null);
  }
  return <Panel className="space-y-4 p-4 sm:p-5">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><h2 className="font-semibold">My attendance</h2>
        <p className="text-sm text-slate-500">Office hours {time(data.office.opensAt)}–{time(data.office.closesAt)} GST</p></div>
      {data.linked&&<span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-medium">{onBreak?'On break':onDuty?'Working':'Clocked out'}</span>}
    </div>
    {!data.linked&&<p className="text-sm text-slate-600">Ask a Super Admin to link your Sophidesk account to an employee record.</p>}
    {data.linked&&!data.eligible&&!onDuty&&<p className="text-sm text-slate-600">Your employment record is outside its active dates.</p>}
    {data.linked&&(data.eligible||onDuty)&&<>
      {(onDuty||fresh)&&<dl className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg bg-slate-50 p-3"><dt className="text-sm text-slate-500">Worked time</dt><dd className="font-semibold tabular-nums">{duration(elapsedWork)}</dd></div>
        <div className="rounded-lg bg-slate-50 p-3"><dt className="text-sm text-slate-500">Break time</dt><dd className="font-semibold tabular-nums">{duration(elapsedBreak)}</dd></div>
      </dl>}
      <p className="text-sm text-slate-600">Each action requests your current location. Location is shared with your Super Admin for attendance reporting.</p>
      {mutation.error&&<ErrorState error={mutation.error}/>}
      <div className="flex flex-wrap gap-2">
        {!onDuty&&<Button icon={Clock} disabled={mutation.busy} onClick={()=>act('CLOCK_IN')}>Clock in</Button>}
        {onDuty&&<>
          <Button disabled={mutation.busy} onClick={()=>act(onBreak?'RESUME':'BREAK')}>{onBreak?'Resume work':'Start break'}</Button>
          <Button variant="secondary" disabled={mutation.busy} onClick={()=>act('CLOCK_OUT')}>Clock out</Button>
        </>}
      </div>
    </>}
  </Panel>;
}

function EmployeeTimeRanking({rows}){
  const [order,setOrder]=useState('most');
  if(rows.some(row=>!row.shift.employeeId)){
    return <p className="text-sm text-slate-500">Employee time ranking requires the updated attendance backend.</p>;
  }
  const totals=new Map();
  for(const {shift,workedSeconds,breakSeconds} of rows){
    const total=totals.get(shift.employeeId)||{name:shift.employee,worked:0,breaks:0,shifts:0};
    total.worked+=workedSeconds;
    total.breaks+=breakSeconds;
    total.shifts++;
    totals.set(shift.employeeId,total);
  }
  const ranking=[...totals.entries()].sort(([,a],[,b])=>
    (order==='most'?b.worked-a.worked:a.worked-b.worked)||a.name.localeCompare(b.name));
  return <section aria-label="Worked time by employee" className="rounded-xl border border-slate-200">
    <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-200 p-3">
      <div>
        <h3 className="font-semibold">Worked time by employee</h3>
        <p className="text-sm text-slate-500">Totals exclude breaks and include time logged so far on open shifts. Only employees with matching shifts appear.</p>
      </div>
      <Field label="Sort by worked time">
        <Select value={order} onChange={event=>setOrder(event.target.value)}
          options={[{value:'most',label:'Most time first'},{value:'least',label:'Least time first'}]}/>
      </Field>
    </div>
    <div className="overflow-x-auto">
      <table className="w-full whitespace-nowrap text-left text-sm">
        <thead className="border-b border-slate-200 text-xs text-slate-600">
          <tr>
            <th scope="col" className="p-3">Employee</th>
            <th scope="col" className="p-3" aria-sort={order==='most'?'descending':'ascending'}>Total worked</th>
            <th scope="col" className="p-3">Total breaks</th>
            <th scope="col" className="p-3">Shifts</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {ranking.map(([employeeId,total])=><tr key={employeeId}>
            <th scope="row" className="p-3 font-semibold">{total.name}</th>
            <td className="p-3 font-semibold tabular-nums">{duration(total.worked)}</td>
            <td className="p-3 tabular-nums">{duration(total.breaks)}</td>
            <td className="p-3 tabular-nums">{total.shifts}</td>
          </tr>)}
        </tbody>
      </table>
    </div>
  </section>;
}

function Reports(){
  const [dates,setDates]=useState(()=>({from:today().slice(0,7)+'-01',to:today()}));
  const [filter,setFilter]=useState('');
  const [selected,setSelected]=useState(null);
  const fromMs=Date.parse(dates.from),toMs=Date.parse(dates.to);
  const valid=Number.isFinite(fromMs)&&Number.isFinite(toMs)&&toMs>=fromMs&&toMs-fromMs<=30*86400000;
  const query=useQuery(signal=>get('/attendance/report',dates,signal),`attendance-report:${dates.from}:${dates.to}`,valid);
  const rows=(query.data||[]).filter(r=>r.shift.employee.toLowerCase().includes(filter.trim().toLowerCase()));
  return <Panel className="space-y-3 p-4 sm:p-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="font-semibold">Attendance report</h2><p className="text-sm text-slate-500">Shifts are grouped by the date they started, in GST.</p></div>
      <Button icon={RefreshCw} variant="secondary" disabled={!valid} onClick={query.reload}>Refresh report</Button>
    </div>
    <div className="grid gap-3 sm:grid-cols-3">
      <Field label="From"><Input type="date" value={dates.from} onChange={e=>setDates({...dates,from:e.target.value})}/></Field>
      <Field label="To"><Input type="date" value={dates.to} onChange={e=>setDates({...dates,to:e.target.value})}/></Field>
      <Field label="Employee"><Input placeholder="Filter by name" value={filter} onChange={e=>setFilter(e.target.value)}/></Field>
    </div>
    {!valid&&<p className="text-sm text-rose-700" role="alert">Choose a valid date range of up to 31 days.</p>}
    {valid&&<QueryState query={query}>
      {!rows.length?<p className="py-4 text-sm text-slate-500">No attendance records match.</p>:<>
        <EmployeeTimeRanking rows={rows}/>
        <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead className="border-b border-slate-200 text-xs text-slate-600"><tr>{['Employee','Clock in (GST)','Clock out (GST)','Worked','Break',''].map(name=><th key={name} scope="col" className="p-2">{name}</th>)}</tr></thead>
          <tbody>{rows.map(({shift,workedSeconds,breakSeconds,events})=><ReportRows key={shift.id}
            {...{shift,workedSeconds,breakSeconds,events}} expanded={selected===shift.id} toggle={()=>setSelected(selected===shift.id?null:shift.id)}/>)}</tbody>
        </table>
        </div>
      </>}
    </QueryState>}
  </Panel>;
}

function ReportRows({shift,workedSeconds,breakSeconds,events,expanded,toggle}){
  return <>
    <tr className="border-b border-slate-100">
      <th scope="row" className="p-2 font-semibold">{shift.employee}</th>
      <td className="p-2">{dateTime(shift.startedAt)}</td><td className="p-2">{shift.endedAt?dateTime(shift.endedAt):'In progress'}</td>
      <td className="p-2 tabular-nums">{duration(workedSeconds)}</td><td className="p-2 tabular-nums">{duration(breakSeconds)}</td>
      <td className="p-2"><Button variant="secondary" aria-expanded={expanded} onClick={toggle}>{expanded?'Hide locations':'Locations'}</Button></td>
    </tr>
    {expanded&&<tr><td colSpan={6} className="bg-slate-50 p-3">
      <p className="mb-2 text-sm">Office hours {time(shift.officeOpens)}–{time(shift.officeCloses)} GST</p>
      <ul className="space-y-1 text-xs">{events.map((e,index)=><li key={index}>
        {label(e.action)} · {dateTime(e.at)} · Lat {e.latitude.toFixed(6)}, Lon {e.longitude.toFixed(6)} · ±{Math.round(e.accuracy)} m
      </li>)}</ul>
    </td></tr>}
  </>;
}

export default function Attendance(){
  const {admin}=useAuth();
  const query=useQuery(signal=>get('/attendance/me',undefined,signal),'my-attendance');
  const [settings,setSettings]=useState(false);
  return <div className="space-y-4">
    <PageHeader title="Attendance" description="Clock in and log breaks.">
      {admin&&query.data&&<Button icon={Settings} onClick={()=>setSettings(true)}>Office hours</Button>}
    </PageHeader>
    <QueryState query={query}>{query.data&&<ClockPanel data={query.data} reload={query.reload}/>}</QueryState>
    {admin&&<Reports/>}
    {settings&&query.data&&<OfficeEditor office={query.data.office} close={()=>setSettings(false)} saved={query.reload}/>}
  </div>;
}
