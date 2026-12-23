import {useEffect,useId,useState} from 'react';
import {ChevronDown,LoaderCircle} from 'lucide-react';
import {get} from '../../services/helpers';
import {Field,Input} from '../../reusable/UI';
import {money} from './pricing';

export default function Lookup({label,value,currency,disabled,enabled=true,selected,onChange,onSelect}){
  const id=useId();
  const [open,show]=useState(false);
  const [results,set]=useState(null);
  const [index,highlight]=useState(-1);
  const search=selected?'':value.trim();
  const key=JSON.stringify([search,currency]);
  const options=results?.key===key?results.rows:null;
  useEffect(()=>{
    if(!open||!enabled||disabled)return;
    const controller=new AbortController();
    const timer=setTimeout(async()=>{
      try{
        const rows=await get('/sales/lookup/'+(currency?'items':'customers'),{search,currency},controller.signal);
        if(!controller.signal.aborted)set({key,rows});
      }catch{if(!controller.signal.aborted)set({key,rows:[],error:true})}
    },300);
    return ()=>{clearTimeout(timer);controller.abort()};
  },[open,enabled,disabled,key,search,currency]);
  function pick(row){onSelect(row);show(false);highlight(-1);set(null)}
  const visible=open&&enabled&&!disabled;
  return <div className="relative min-w-0">
    <Field label={label} required><Input role="combobox" autoComplete="off" aria-autocomplete="list" aria-expanded={visible}
      aria-controls={visible?id:undefined} aria-activedescendant={visible&&options?.[index]?id+index:undefined}
      value={value} maxLength={160} required pattern=".*\S.*" disabled={disabled}
      placeholder={currency?'Search '+currency+' items or enter a custom item':'Search name, email or phone'}
      onChange={e=>{onChange(e.target.value);show(true);highlight(-1)}}
      onFocus={e=>{if(selected)e.target.select();show(true)}} onClick={()=>show(true)} onBlur={()=>{show(false);highlight(-1);set(null)}}
      onKeyDown={e=>{
        if(e.key==='Escape'){show(false);return}
        if(!enabled)return;
        if(['ArrowDown','ArrowUp'].includes(e.key)){
          e.preventDefault();show(true);
          if(options?.length)highlight(e.key==='ArrowDown'?(index+1)%options.length:Math.max(index-1,0));
        }
        if(e.key==='Enter'&&visible&&(options?.[index]||!currency)){
          e.preventDefault();if(options?.[index])pick(options[index]);else if(options?.length===1)pick(options[0]);
        }
      }}/></Field>
    {enabled&&<span className="pointer-events-none absolute bottom-3 right-3 text-slate-400">{visible&&!options?<LoaderCircle className="animate-spin" size={16}/>:<ChevronDown size={16}/>}</span>}
    {visible&&<div id={id} role="listbox" className="absolute z-30 mt-1 max-h-60 w-full overflow-auto rounded-xl border bg-white p-1 shadow-float">
      {!options?.length&&<p className="p-3 text-sm text-slate-500">{!options?'Searching…':results.error?'Search unavailable. Try again.':currency?'No match. You can use a custom item.':'No matching customer'}</p>}
      {options?.map((r,i)=><button type="button" tabIndex={-1} id={id+i} role="option" key={r.id} aria-selected={index===i}
        className={'block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-brand-50 '+(index===i?'bg-brand-50':'')}
        onMouseDown={e=>e.preventDefault()} onClick={()=>pick(r)}>
        <strong>{currency?r.product:r.name}</strong><span className="block text-xs text-slate-500">{currency?money(currency,r.rate):[r.company,r.email,r.currency].filter(Boolean).join(' · ')}</span>
      </button>)}
    </div>}
  </div>;
}
