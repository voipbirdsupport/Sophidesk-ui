import {useState} from 'react';
import {Plus,Trash2,Save,ArrowLeft} from 'lucide-react';
import {useAuth} from '../../auth/AuthProvider';
import {useQuery} from '../../hooks/useQuery';
import {useMutation} from '../../hooks/useMutation';
import {Button,Field,Input,Textarea,PageHeader,ErrorState,QueryState,IconButton} from '../../reusable/UI';
import {allPages} from '../../services/helpers';
import {inventory} from '../../services/inventoryService';
import {customers,defaults,save} from '../../services/sales';
import {CustomerEditor} from './Customers';
import {Choice,currencies,Fields,Section} from './SalesUI';
import {totals,money} from './pricing';

const line=()=>({product:'',description:'',quantity:'1',rate:'0',discount:'0',tax:'0'});
import {today,invoiceNo,offset,terms as paymentTerms,methods} from './invoiceMath';
export const number=n=>'EST-'+String(n).padStart(6,'0');
export default function EstimateEditor(props){
  const q=useQuery(defaults,'estimate-defaults',!props.row);
  if(!props.row&&!q.data)return <QueryState query={q}/>;
  return <Draft {...props} terms={q.data?.terms}/>;
}

function Draft({row,terms,onClose,onDone,invoice=false}){
  const {user,can}=useAuth();
  const [f,update]=useState(()=>row?.document||{customerId:'',date:today(),expiry:'',currency:'AED',salesperson:user.displayName||'',terms,inclusive:false,lines:[line()]});
  const [adding,add]=useState(false);
  const [search,find]=useState('');
  const [due,setDue]=useState(row?.due||f.date);
  const [mode,setMode]=useState(row?.mode||'');
  const [term,setTerm]=useState(()=>paymentTerms(f.date,due));
  const clients=useQuery(customers,'estimate-customers');
  const catalog=useQuery(()=>allPages(inventory.list),'estimate-catalog',can('INVENTORY:READ'));
  const mutation=useMutation();
  const set=(key,value)=>update(prev=>({...prev,[key]:value}));
  function setDateField(key,value){
    if(key==='paymentTerms'){
      setTerm(value);
      if(value!=='Custom')setDue(offset(f.date,Number(value.split(' ')[1])||0));
    }else if(key==='due'){
      setDue(value);
      setTerm(paymentTerms(f.date,value));
    }else if(key==='mode')setMode(value);
    else{
      if(key==='date'&&term!=='Custom')setDue(offset(value,Number(term.split(' ')[1])||0));
      set(key,value);
    }
  }
  const patch=(i,values)=>set('lines',f.lines.map((l,j)=>i===j?{...l,...values}:l));
  const summary=totals(f);
  const options=(clients.data||[]).filter(c=>c.id===f.customerId||[c.name,c.company,c.email,c.phone].join(' ').toLowerCase().includes(search.toLowerCase()));
  const products=(catalog.data||[]).filter(p=>p.currency===f.currency);
  function submit(e){
    e.preventDefault();
    const data={...f,expiry:f.expiry||null,lines:f.lines.map(l=>({...l,product:l.product.trim()}))};
    mutation.run(()=>invoice?save('invoices',row,{document:data,due,mode}):save('estimates',row,data),onDone,'Draft saved');
  }
  function changeCurrency(currency){
    if(f.lines.some(l=>Number(l.rate))&&!window.confirm('Changing currency clears all unit rates. Continue?'))return;
    update({...f,currency,lines:f.lines.map(l=>({...l,rate:''}))});
  }
  return <>
    <form className="space-y-4" onSubmit={submit}>
      <PageHeader eyebrow={invoice?'Sales · Invoices':'Sales · Estimates'} title={invoice?(row?'Edit '+invoiceNo(row.number):'New invoice'):row?'Edit '+number(row.number):'New estimate'}
        description={row?'Saving refreshes company and customer details.':invoice?'An invoice number is assigned when you save.':'An estimate number is assigned when you save.'}>
        <Button variant="secondary" icon={ArrowLeft} onClick={onClose} disabled={mutation.busy}>Cancel</Button>
        <Button icon={Save} type="submit" busy={mutation.busy} disabled={!clients.data}>Save draft</Button>
      </PageHeader>
      {mutation.error&&<ErrorState error={mutation.error}/>}
      <fieldset disabled={mutation.busy} className="space-y-4">
        <Section title="Customer & dates" action={!row?.estimate&&can('SALES_DOCUMENTS:CREATE')&&<Button variant="secondary" icon={Plus} onClick={()=>add(true)}>New customer</Button>}>
          <QueryState query={clients}>
            <div className="grid gap-3 sm:grid-cols-[1fr_1.5fr_7rem]">
              <Field label="Find customer"><Input disabled={!!row?.estimate} type="search" value={search} onChange={e=>find(e.target.value)} placeholder="Name, email or phone"/></Field>
              <Field label="Customer" required><select className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-sm" required disabled={!!row?.estimate} value={f.customerId}
                onChange={e=>{const customerId=e.target.value;const c=options.find(x=>x.id===customerId);
                  update({...f,customerId,currency:c&&!f.lines.some(l=>l.product||Number(l.rate))?c.currency:f.currency})}}>
                <option value="">Select customer</option>{options.map(c=><option value={c.id} key={c.id}>{c.name} {c.email&&'· '+c.email}</option>)}
              </select></Field>
              <Field label="Currency"><Choice values={currencies} value={f.currency} onChange={e=>changeCurrency(e.target.value)}/></Field>
            </div>
          </QueryState>
          {invoice?<Fields value={{...f,due,mode,paymentTerms:term}} set={setDateField} fields={[
            ['reference','Order number','text',{maxLength:100}],['date','Invoice date','date',{required:true}],
            ['paymentTerms','Payment terms',['Due on receipt','Net 7','Net 15','Net 30','Net 45','Net 60','Net 90','Custom']],
            ['due','Due date','date',{required:true,min:f.date}],['salesperson','Salesperson'],['mode','Expected payment mode',['',...methods]],
            ['project','Project'],['subject','Subject','text',{maxLength:400}]
          ]}/>:<Fields value={f} set={set} fields={[[ 'reference','Reference','text',{maxLength:100}],['date','Estimate date','date',{required:true}],['expiry','Expiry date','date',{min:f.date}],['salesperson','Salesperson'],['project','Project'],['subject','Subject','text',{maxLength:400}]]}/>}
        </Section>
        <Section title="Items" action={<Choice aria-label="Tax calculation" values={['Tax exclusive','Tax inclusive']} value={f.inclusive?'Tax inclusive':'Tax exclusive'} onChange={e=>set('inclusive',e.target.value==='Tax inclusive')}/>}>
          {catalog.error&&<ErrorState error={catalog.error} onRetry={catalog.reload}/>}
          {can('INVENTORY:READ')&&<select aria-label="Add from inventory" value="" disabled={catalog.loading||f.lines.length>=100}
            className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-sm" onChange={e=>{
              const item=products.find(p=>p.id===e.target.value);
              if(!item)return;
              const next={...line(),product:item.product,rate:item.rate};
              const index=f.lines.findIndex(l=>!l.product&&!l.description&&!Number(l.rate));
              if(index<0)set('lines',[...f.lines,next]);else patch(index,next);
            }}>
            <option value="">{catalog.loading?'Loading items…':products.length?'Add from inventory · '+f.currency:'No inventory items in '+f.currency+' · Enter a custom item below'}</option>
            {products.map(p=><option key={p.id} value={p.id}>{p.product} · {money(p.currency,p.rate)}</option>)}
          </select>}
          {f.lines.map((l,i)=><div key={i} className="grid gap-3 rounded-xl border border-slate-200 p-3 xl:grid-cols-[minmax(12rem,2fr)_3fr_auto]">
            <div className="space-y-2">
              <Field label={'Item '+(i+1)} required><Input value={l.product} required pattern=".*\S.*" maxLength={160} onChange={e=>patch(i,{product:e.target.value})}/></Field>
              <Textarea aria-label="Description" placeholder="Description" rows={2} maxLength={2000} value={l.description||''} onChange={e=>patch(i,{description:e.target.value})}/>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_1.45fr_1fr_1fr]">
              {[['quantity','Quantity',6],['rate','Unit rate',12],['discount','Discount %',3],['tax','Tax %',3]].map(([key,label,digits])=>
                <Field key={key} label={label}><Input inputMode="decimal" required
                  pattern={digits===3?'(100([.]0{1,2})?|[0-9]{1,2}([.][0-9]{1,2})?)':(key==='quantity'?'(?!0+([.]0+)?$)':'')+'[0-9]{1,'+digits+'}([.][0-9]{1,2})?'}
                  title={digits===3?'Enter 0 to 100 with up to two decimals':'Enter up to '+digits+' digits and two decimals'}
                  value={l[key]} onChange={e=>patch(i,{[key]:e.target.value})}/></Field>)}
            </div>
            <div className="flex items-center justify-between gap-2 sm:items-end xl:flex-col">
              <strong className="text-sm tabular-nums">{money(f.currency,summary.lines[i].amount)}</strong>
              <IconButton title="Remove item" disabled={f.lines.length===1} icon={Trash2} onClick={()=>set('lines',f.lines.filter((_,j)=>j!==i))}/>
            </div>
          </div>)}
          <div className="flex flex-wrap items-start justify-between gap-4">
            <Button icon={Plus} disabled={f.lines.length>=100} variant="secondary" onClick={()=>set('lines',[...f.lines,line()])}>Add row</Button>
            <div className="w-full space-y-2 rounded-xl bg-slate-50 p-4 text-sm tabular-nums sm:w-80">
              {[['Subtotal',summary.subtotal],['Tax',summary.tax],['Total',summary.amount]].map(([label,value])=>
                <div key={label} className="flex justify-between gap-3 last:border-t last:pt-3 last:font-bold">{label}<span>{money(f.currency,value)}</span></div>)}
            </div>
          </div>
        </Section>
        <div className="grid gap-4 sm:grid-cols-2">
          {['notes','terms'].map(k=><Field key={k} label={k==='notes'?'Customer notes':'Terms and conditions'}>
            <Textarea maxLength={3000} rows={4} value={f[k]||''} onChange={e=>set(k,e.target.value)}/>
          </Field>)}
        </div>
      </fieldset>
      <div className="flex justify-end"><Button type="submit" busy={mutation.busy} disabled={!clients.data}>Save draft</Button></div>
    </form>
    {adding&&<CustomerEditor onClose={()=>add(false)} onDone={id=>{set('customerId',id);find('');clients.reload()}}/>}
  </>;
}
