import {useState} from 'react';
import {gstToday} from '../utils/performance';
import {Button,Input,Select} from './UI';

const initialDates=()=>({from:gstToday(),to:gstToday()});
export function useDateRange(pager){
  const [value,setValue]=useState({mode:'today'});
  const [draft,setDraft]=useState(initialDates);
  const [editing,setEditing]=useState(false);
  const set=next=>{pager.reset();setValue(next);setEditing(false);};
  const choose=mode=>{
    if(mode==='custom'){setDraft(value.mode==='custom'?{from:value.from,to:value.to}:initialDates());setEditing(true);}
    else set({mode});
  };
  return {value,draft,setDraft,set,choose,editing,cancel:()=>setEditing(false),params:value.mode==='all'?{range:'all'}:value.mode==='custom'?{from:value.from,to:value.to}:{range:'today'},key:JSON.stringify(value)};
}
export default function DateRange({date}){
  const {value,editing,choose}=date;
  const custom=value.mode==='custom'&&!editing?`${value.from} – ${value.to}`:'Custom range…';
  return <Select aria-label="Date range (GST)" value={editing?'custom':value.mode} options={[{value:'today',label:'Today (GST)'},{value:'all',label:'All dates'},{value:'custom',label:custom}]} onChange={e=>choose(e.target.value)}/>;
}
export function DateRangeFields({date}){
  const {value,draft,setDraft,set,editing,cancel}=date;
  const invalid=!draft.from||!draft.to||draft.from>draft.to;
  if(!editing)return value.mode==='custom'?<div className="flex flex-wrap items-center gap-2 text-xs text-slate-600"><span>GST: {value.from} – {value.to}</span><Button variant="ghost" className="!px-2 !py-1" onClick={()=>date.choose('custom')}>Edit dates</Button></div>:null;
  return <div className="flex flex-wrap items-end gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2" aria-label="Custom dates (GST)">
    <label className="min-w-0 flex-1 sm:max-w-[180px]"><span className="mb-1 block text-xs font-medium text-slate-600">From (GST)</span><Input aria-label="From date" type="date" value={draft.from} onChange={e=>setDraft({...draft,from:e.target.value})}/></label>
    <label className="min-w-0 flex-1 sm:max-w-[180px]"><span className="mb-1 block text-xs font-medium text-slate-600">To (GST)</span><Input aria-label="To date" type="date" value={draft.to} min={draft.from} onChange={e=>setDraft({...draft,to:e.target.value})}/></label>
    <Button disabled={invalid} onClick={()=>set({mode:'custom',...draft})}>Apply</Button><Button variant="ghost" onClick={cancel}>Cancel</Button>
    {invalid&&<p className="w-full text-xs text-red-700">Select a valid start and end date.</p>}
  </div>;
}
