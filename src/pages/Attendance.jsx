import {useEffect,useState} from 'react';
import {Clock,MapPin,Pencil,RefreshCw,Settings,Unlock} from 'lucide-react';
import {useOutletContext} from 'react-router-dom';
import {useAuth} from '../auth/AuthProvider';
import {useQuery} from '../hooks/useQuery';
import {useMutation} from '../hooks/useMutation';
import {get,post,put} from '../services/helpers';
import {Button,ErrorState,Field,IconButton,Input,PageHeader,Panel,QueryState,Select,Textarea} from '../reusable/UI';
import DataTable from '../reusable/DataTable';
import Modal from '../reusable/Modal';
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
  const [locating,setLocating]=useState(false);
  const [locationError,setLocationError]=useState('');
  const [accuracy,setAccuracy]=useState(null);

  async function useCurrentLocation(setForm){
    setLocating(true);
    setLocationError('');
    setAccuracy(null);
    try {
      const {latitude,longitude,accuracy}=await locate();
      setForm(form=>({...form,latitude,longitude}));
      setAccuracy(Math.round(accuracy));
    } catch(error) {
      setLocationError(error.message);
    } finally {
      setLocating(false);
    }
  }

  return <RecordEditor title="Office hours and location"
    description="Times are in GST. For forgotten clock-outs, work time is capped at office closing time or midnight, whichever comes first."
    initial={{opensAt:time(office.opensAt),closesAt:time(office.closesAt),latitude:office.latitude??'',
      longitude:office.longitude??'',radiusMeters:office.radiusMeters??150}} onClose={close} onDone={saved} disabled={locating}
    onSave={form=>put('/attendance/office',{...form,latitude:form.latitude===''?null:Number(form.latitude),
      longitude:form.longitude===''?null:Number(form.longitude)})}
    render={(form,set,setForm)=><div className="grid gap-3 sm:grid-cols-2">
      <Field label="Office opens" required><Input required type="time" value={form.opensAt} onChange={e=>set('opensAt',e.target.value)}/></Field>
      <Field label="Office closes" required><Input required type="time" value={form.closesAt} onChange={e=>set('closesAt',e.target.value)}/></Field>
      <div className="space-y-2 sm:col-span-2">
        <Button type="button" variant="secondary" icon={MapPin} busy={locating} onClick={()=>useCurrentLocation(setForm)}>
          Use current location
        </Button>
        <p className="text-sm text-slate-500">Capture your location while at the office, then review the coordinates before saving.</p>
        {locationError&&<p role="alert" className="text-sm text-red-700">{locationError}</p>}
        {accuracy!==null&&<p role="status" className="text-sm text-slate-600">
          Reported accuracy: ±{accuracy} m.{accuracy>Number(form.radiusMeters)&&' This exceeds the office radius. Try again on a device with precise location.'}
        </p>}
      </div>
      <Field label="Office latitude"><Input type="number" min="-90" max="90" step="any" value={form.latitude} disabled={locating} onChange={e=>{set('latitude',e.target.value);setAccuracy(null);}}/></Field>
      <Field label="Office longitude"><Input type="number" min="-180" max="180" step="any" value={form.longitude} disabled={locating} onChange={e=>{set('longitude',e.target.value);setAccuracy(null);}}/></Field>
      <Field label="Office radius (meters)" required><Input type="number" required min="10" max="10000" value={form.radiusMeters} onChange={e=>set('radiusMeters',e.target.value)}/></Field>
    </div>}/>;
}

function ClockPanel({data,reload,canClock}){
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
    {data.approvedLeave&&<p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">You have approved leave today. Clock-in is unavailable.</p>}
    {data.linked&&(data.eligible||onDuty)&&<>
      {(onDuty||fresh)&&<dl className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg bg-slate-50 p-3"><dt className="text-sm text-slate-500">Worked time</dt><dd className="font-semibold tabular-nums">{duration(elapsedWork)}</dd></div>
        <div className="rounded-lg bg-slate-50 p-3"><dt className="text-sm text-slate-500">Break time</dt><dd className="font-semibold tabular-nums">{duration(elapsedBreak)}</dd></div>
      </dl>}
      {!onDuty&&data.clockedInToday&&data.canClockIn===false&&!data.approvedLeave&&
        <p className="text-sm text-slate-600">You already clocked out today. Ask an attendance reviewer to allow another clock-in.</p>}
      {open?.shift.status==='ABSENT'&&<p className="text-sm text-amber-800">{open.shift.statusReason||'Marked absent'}</p>}
      {canClock&&<p className="text-sm text-slate-600">Clocking in more than 30 minutes after the configured office start time marks you Absent. Your clock actions share your location with authorized attendance reviewers.</p>}
      {mutation.error&&<ErrorState error={mutation.error}/>}
      {canClock&&<div className="flex flex-wrap gap-2">
        {!onDuty&&!fresh?.shift.endedAt&&data.canClockIn!==false&&<Button icon={Clock} disabled={mutation.busy||data.approvedLeave} onClick={()=>act('CLOCK_IN')}>Clock in</Button>}
        {onDuty&&<>
          <Button disabled={mutation.busy} onClick={()=>act(onBreak?'RESUME':'BREAK')}>{onBreak?'Resume work':'Start break'}</Button>
          <Button variant="secondary" disabled={mutation.busy} onClick={()=>act('CLOCK_OUT')}>Clock out</Button>
        </>}
      </div>}
    </>}
  </Panel>;
}

function EmployeeTimeRanking({rows,order,setOrder}){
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
  const ranking=[...totals.entries()].map(([id,total])=>({id,...total})).sort((a,b)=>
    (order==='most'?b.worked-a.worked:a.worked-b.worked)||a.name.localeCompare(b.name));
  return <DataTable rows={ranking}
    emptyTitle="No matching employees" emptyDetail="Choose another date range or clear the employee filter."
    toolbar={<div className="grid w-full gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(10rem,auto)] sm:items-end">
      <div>
        <h3 className="font-semibold">Worked time by employee</h3>
        <p className="text-sm text-slate-500">Totals exclude breaks and include work logged so far on open shifts.</p>
      </div>
      <Field label="Sort by worked time">
        <Select value={order} onChange={event=>setOrder(event.target.value)}
          options={[{value:'most',label:'Most time first'},{value:'least',label:'Least time first'}]}/>
      </Field>
    </div>}
    columns={[
      {key:'name',label:'Employee',render:row=><strong>{row.name}</strong>},
      {key:'worked',label:'Total worked',cellClass:'tabular-nums',render:row=><strong>{duration(row.worked)}</strong>},
      {key:'breaks',label:'Total breaks',cellClass:'tabular-nums',render:row=>duration(row.breaks)},
      {key:'shifts',label:'Shifts',cellClass:'tabular-nums'},
    ]}/>;
}

const workLocation={IN_OFFICE:'In Office',OUT_OF_OFFICE:'Out of Office',UNCERTAIN:'Location uncertain',UNKNOWN:'Unknown'};
const shiftColumns=[
  {key:'employee',label:'Employee',render:row=><strong>{row.shift.employee}</strong>},
  {key:'startedAt',label:'Clock in (GST)',render:row=>dateTime(row.shift.startedAt)},
  {key:'endedAt',label:'Clock out (GST)',render:row=>row.shift.endedAt?<>{dateTime(row.shift.endedAt)}{row.shift.autoClosedAt&&<span className="block text-xs text-slate-500">Auto clock-out</span>}</>:'In progress'},
  {key:'workedSeconds',label:'Worked',cellClass:'tabular-nums',render:row=>duration(row.workedSeconds)},
  {key:'breakSeconds',label:'Break',cellClass:'tabular-nums',render:row=>duration(row.breakSeconds)},
  {key:'status',label:'Status',render:row=><span title={row.shift.statusReason||undefined}
    className={row.shift.status==='ABSENT'?'font-semibold text-red-700':'font-semibold text-emerald-700'}>{label(row.shift.status)}</span>},
  {key:'location',label:'Clock-in location',render:row=>workLocation[row.shift.officeLocation]||'Unknown'},
];

function Reports({canManage}){
  const [dates,setDates]=useState(()=>({from:today().slice(0,7)+'-01',to:today()}));
  const [filter,setFilter]=useState('');
  const [selected,setSelected]=useState(null);
  const [statusEditor,setStatusEditor]=useState(null);
  const [reentry,setReentry]=useState(null);
  const [view,setView]=useState('employees');
  const [order,setOrder]=useState('most');
  const fromMs=Date.parse(dates.from),toMs=Date.parse(dates.to);
  const valid=Number.isFinite(fromMs)&&Number.isFinite(toMs)&&toMs>=fromMs&&toMs-fromMs<=30*86400000;
  const query=useQuery(signal=>get('/attendance/report',dates,signal),`attendance-report:${dates.from}:${dates.to}`,valid);
  const rows=(query.data||[]).filter(r=>r.shift.employee.toLowerCase().includes(filter.trim().toLowerCase()));
  return <section aria-label="Attendance report" className="space-y-3">
    <Panel className="space-y-4 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="font-semibold">Attendance report</h2><p className="text-sm text-slate-500">Shifts are grouped by their start date in GST.</p></div>
        <Button icon={RefreshCw} variant="secondary" disabled={!valid||query.loading} onClick={query.reload}>Refresh report</Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="From"><Input type="date" value={dates.from} onChange={e=>setDates({...dates,from:e.target.value})}/></Field>
        <Field label="To"><Input type="date" value={dates.to} onChange={e=>setDates({...dates,to:e.target.value})}/></Field>
        <div className="sm:col-span-2 lg:col-span-1">
          <Field label="Employee"><Input placeholder="Filter by name" value={filter} onChange={e=>setFilter(e.target.value)}/></Field>
        </div>
      </div>
      {!valid&&<p className="text-sm text-rose-700" role="alert">Choose a valid date range of up to 31 days.</p>}
      <div role="group" aria-label="Report view" className="flex flex-wrap gap-1">
        {[['employees','Employee totals'],['shifts','Shift log']].map(([key,name])=>
          <Button key={key} variant={view===key?'primary':'secondary'} aria-pressed={view===key}
            onClick={()=>setView(key)}>{name}</Button>
        )}
      </div>
    </Panel>
    {valid&&<QueryState query={query}>
      {view==='employees'
        ?<EmployeeTimeRanking rows={rows} order={order} setOrder={setOrder}/>
        :<DataTable columns={shiftColumns} rows={rows.map(row=>({...row,id:row.shift.id}))}
          emptyTitle="No matching shifts" emptyDetail="Choose another date range or clear the employee filter."
          actions={row=><>
            {row.events.length>0&&<IconButton icon={MapPin} title="View attendance map" onClick={()=>setSelected(row)}/>}
            {canManage&&<IconButton icon={Pencil} title="Change attendance status" onClick={()=>setStatusEditor(row)}/>}
            {canManage&&row.shift.endedAt&&dubaiInput(row.shift.startedAt).slice(0,10)===today()&&
              <IconButton icon={Unlock} title="Allow another clock-in today" onClick={()=>setReentry(row)}/>}
          </>}/>}
    </QueryState>}
    {statusEditor&&<RecordEditor title={`Attendance status · ${statusEditor.shift.employee}`}
      initial={{status:statusEditor.shift.status||'PRESENT',reason:''}}
      onClose={()=>setStatusEditor(null)} onDone={query.reload}
      onSave={form=>put(`/attendance/shifts/${statusEditor.shift.id}/status`,form)}
      render={(form,set)=><>
        <Field label="Status"><Select options={[{value:'PRESENT',label:'Present'},{value:'ABSENT',label:'Absent'}]}
          value={form.status} onChange={e=>set('status',e.target.value)}/></Field>
        <Field label="Reason" required><Textarea required maxLength={500} value={form.reason} onChange={e=>set('reason',e.target.value)}/></Field>
      </>}/>}
    {reentry&&<RecordEditor title={`Allow another clock-in · ${reentry.shift.employee}`}
      description="Allows one more clock-in today."
      initial={{reason:''}} onClose={()=>setReentry(null)} onDone={query.reload}
      onSave={form=>post(`/attendance/shifts/${reentry.shift.id}/allow-clock-in`,form)}
      render={(form,set)=><Field label="Reason" required><Textarea required maxLength={500}
        value={form.reason} onChange={e=>set('reason',e.target.value)}/></Field>}/>}
    {selected&&<ShiftLocations row={selected} close={()=>setSelected(null)}/>}
  </section>;
}

function ShiftLocations({row:{shift,events},close}){
  const [index,setIndex]=useState(0);
  const point=events[index];
  const mapUrl=point?new URL('https://www.openstreetmap.org/export/embed.html'):null;
  if(mapUrl){
    const delta=.004;
    const {latitude,longitude}=point;
    mapUrl.search=new URLSearchParams({
      bbox:[Math.max(-180,longitude-delta),Math.max(-85,latitude-delta),Math.min(180,longitude+delta),Math.min(85,latitude+delta)].join(','),
      marker:`${latitude},${longitude}`,layer:'mapnik',
    });
  }
  return <Modal title={`Shift locations · ${shift.employee}`} description={dateTime(shift.startedAt)} onClose={close}>
    <div className="space-y-3">
      {point&&<>
        <Field label="Attendance event">
          <Select options={events.map((event,i)=>({value:String(i),label:`${label(event.action)} · ${dateTime(event.at)}`}))}
            value={String(index)} onChange={e=>setIndex(Number(e.target.value))}/>
        </Field>
        {Math.abs(point.latitude)<85&&<iframe title="Attendance location map" src={mapUrl.href}
          referrerPolicy="no-referrer" className="h-64 w-full rounded-lg border border-slate-200"/>}
        <p className="break-words text-sm text-slate-600">Lat {point.latitude.toFixed(6)}, Lon {point.longitude.toFixed(6)} · ±{Math.round(point.accuracy)} m</p>
      </>}
      {shift.officeLocation==='UNCERTAIN'&&<p className="text-sm text-amber-800">
        The clock-in location could be inside or outside the office radius. A more precise location reading is needed.
      </p>}
      {shift.autoClosedAt&&<p className="text-sm text-slate-600">Auto clock-out processed for {dateTime(shift.autoClosedAt)} GST.</p>}
      {shift.statusReason&&<p className="break-words text-sm text-slate-600">{shift.statusReason}</p>}
    </div>
  </Modal>;
}

export default function Attendance(){
  const {can}=useAuth();
  const {attendance}=useOutletContext();
  const self=can('ATTENDANCE:READ');
  const review=can('ATTENDANCE_REVIEW:READ');
  const canManage=can('ATTENDANCE_REVIEW:READ','ATTENDANCE_REVIEW:UPDATE');
  const office=useQuery(signal=>get('/attendance/office',undefined,signal),'attendance-office',canManage&&!self);
  const settingsData=self?attendance.data?.office:office.data;
  const [settings,setSettings]=useState(false);
  return <div className="space-y-4">
    <PageHeader title="Attendance" description={self?'Clock in and log breaks.':'Review recorded employee attendance.'}>
      {canManage&&settingsData&&<Button icon={Settings} onClick={()=>setSettings(true)}>Office settings</Button>}
    </PageHeader>
    {self&&<QueryState query={attendance}>{attendance.data&&<ClockPanel data={attendance.data}
      reload={attendance.reload} canClock={can('ATTENDANCE:CREATE')}/>}</QueryState>}
    {office.error&&<ErrorState error={office.error} onRetry={office.reload}/>}
    {review&&<Reports canManage={canManage}/>}
    {!self&&!review&&<p className="text-sm text-slate-600">Attendance access is required.</p>}
    {settings&&settingsData&&<OfficeEditor office={settingsData} close={()=>setSettings(false)}
      saved={()=>{office.reload();attendance.reload();}}/>}
  </div>;
}
