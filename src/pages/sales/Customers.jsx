import {useState} from 'react';
import {Plus,Pencil,Trash2,Copy} from 'lucide-react';
import {useAuth} from '../../auth/AuthProvider';
import {useQuery} from '../../hooks/useQuery';
import {PageHeader,Button,IconButton,Field,Textarea,QueryState} from '../../reusable/UI';
import {Actions,salesBulkDelete} from './SalesActions';
import RecordEditor from '../../reusable/RecordEditor';
import {customers,detail,save} from '../../services/sales';
import {Fields,Directory,currencies,linkStyle} from './SalesUI';
import {money} from './pricing';

const blank={name:'',type:'Business',company:'',phone:'',email:'',currency:'AED',balance:'0',fields:{language:'English',terms:'Due on receipt'},contacts:[]};
const tabs=['Other details','Address','Contact persons','Custom fields','Reporting tags','Remarks'];
const salutation=['','Mr','Ms','Mrs','Dr','Prof'];
const contact=[['salutation','Salutation',salutation],['first','First name'],['last','Last name']];
const address=[['attention','Attention'],['country','Country / region'],['street','Street 1'],['street2','Street 2'],['city','City'],['state','State / emirate'],['zip','Postal code'],['phone','Phone','tel'],['fax','Fax']];
const tax=[['tin','TIN / TRN'],['buyerLabel','Buyer ID label'],['buyer','Buyer ID value'],['authority','Buyer ID authority'],['legal','Legal name'],['locationType','Location code type'],['location','Location code value'],['electronic','Electronic address'],['tax','Tax treatment','text',{required:true}],['supply','Place of supply','text',{required:true}],['terms','Payment terms']];
const columns=[
  {key:'name',label:'Customer'}, {key:'company',label:'Company',render:r=>r.company||'—'},
  {key:'email',label:'Email',render:r=>r.email||'—'}, {key:'phone',label:'Phone',render:r=>r.phone||r.mobile||'—'},
  {key:'balance',label:'Opening balance',render:r=>money(r.currency,r.balance)}
];

function CustomerForm({f,set,readOnly=false}){
  const [tab,select]=useState(tabs[0]);
  const fields=f.fields;
  const change=(k,v)=>set('fields',{...fields,[k]:v});
  function copy(){
    const next={...fields};
    for(const [key] of address) for(const suffix of ['','_ar']) next['ship_'+key+suffix]=fields['bill_'+key+suffix]||'';
    set('fields',next);
  }
  return <>
    <fieldset disabled={readOnly} className="space-y-4">
    <Fields value={f} set={set} fields={[['type','Customer type',['Business','Individual']],['name','Display name','text',{required:true,pattern:'.*\\S.*'}],['company','Company name']]}/>
    <Fields value={fields} set={change} fields={[['arabic','Display name · Arabic','text',{dir:'rtl'}],['language','Customer language',['English','Arabic','Urdu']],['mobile','Mobile','tel',{maxLength:40}]]}/>
    <h3 className="text-sm font-semibold">Primary contact</h3>
    <Fields value={fields} set={change} fields={contact}/>
    <Fields value={f} set={set} fields={[['email','Email','email'],['phone','Work phone','tel',{maxLength:40}],['currency','Currency',currencies]]}/>
    </fieldset>
    <div className="flex flex-wrap gap-1 border-b border-slate-200 pb-2">{tabs.map(t=>
      <button type="button" key={t} aria-pressed={t===tab} onClick={()=>select(t)}
        className={'rounded-lg px-3 py-2 text-xs font-semibold '+(t===tab?'bg-brand-700 text-white':'text-slate-600 hover:bg-slate-100')}>{t}</button>)}</div>
    {tabs.map((t,i)=><fieldset key={t} disabled={readOnly} hidden={tab!==t} onInvalidCapture={e=>{const input=e.target;select(t);requestAnimationFrame(()=>input.focus())}} className="space-y-4">
      {i===0&&<>
        <Fields value={fields} set={change} fields={tax}/>
        <Fields value={f} set={set} fields={[[ 'balance','Opening balance · '+f.currency,'number',{required:true,step:'0.01',min:'-999999999999.99',max:'999999999999.99'} ]]}/>
      </>}
      {i===1&&['bill_','ship_'].map((prefix,index)=><div key={prefix} className="space-y-3">
        <div className="flex flex-wrap items-center justify-between"><h3 className="font-semibold">{index?'Shipping':'Billing'} address</h3>
        {index===1&&<Button variant="secondary" icon={Copy} onClick={copy}>Copy billing address</Button>}</div>
        <Fields value={fields} set={change} fields={address.map(([k,l,type])=>[prefix+k,l,type])}/>
        <details open={!!fields[prefix+'street_ar']}><summary className="mb-3 cursor-pointer text-sm font-semibold text-brand-700">Arabic address</summary>
        <Fields value={fields} set={change} fields={address.map(([k,l])=>[prefix+k,l+' · Arabic','text',{dir:'rtl'}])}/></details>
      </div>)}
      {i===2&&<>{f.contacts.map((person,j)=><div key={j} className="rounded-xl border border-slate-200 p-3">
        <div className="flex items-center justify-between text-sm font-semibold">Contact {j+1}
          <IconButton icon={Trash2} title="Remove contact" onClick={()=>set('contacts',f.contacts.filter((_,n)=>n!==j))}/></div>
        <Fields value={person} set={(k,v)=>set('contacts',f.contacts.map((p,n)=>n===j?{...p,[k]:v}:p))}
          fields={[...contact,['email','Email','email'],['phone','Work phone','tel'],['mobile','Mobile','tel']]}/>
      </div>)}<Button icon={Plus} variant="secondary" disabled={f.contacts.length>=30} onClick={()=>set('contacts',[...f.contacts,{}])}>Add contact person</Button></>}
      {i===3&&[1,2,3].map(n=><Fields key={n} value={fields} set={change} fields={[[ 'key'+n,'Field name '+n ],['value'+n,'Value '+n]]}/>)}
      {i===4&&<Fields value={fields} set={change} fields={[[ 'tags','Tags separated by commas' ]]}/>}
      {i===5&&<Field label="Internal remarks"><Textarea maxLength={2000} value={fields.remarks||''} onChange={e=>change('remarks',e.target.value)}/></Field>}
    </fieldset>)}
  </>;
}

export function CustomerEditor({id,onClose,onDone,readOnly=false}){
  const q=useQuery(signal=>detail('customers',id,signal),'customer:'+id,!!id);
  if(id&&!q.data) return <QueryState query={q}/>;
  if(readOnly)return <section className="space-y-5 rounded-xl border bg-white p-5"><PageHeader title="Customer details"><Button onClick={onClose}>Back to customers</Button></PageHeader>
    <div className="space-y-4"><CustomerForm readOnly f={q.data.profile} set={()=>{}}/></div>
  </section>;
  return <RecordEditor page title={id?'Edit customer':'New customer'} initial={q.data?.profile||blank}
    onClose={onClose} onDone={onDone} onSave={f=>save('customers',q.data,{...f,name:f.name.trim()})}
    saveLabel={id?'Save changes':'Create customer'} message="Customer saved"
    render={(f,set)=><CustomerForm f={f} set={set}/>}/>;
}

export default function Customers(){
  const {can}=useAuth();
  const q=useQuery(customers,'sales-customers');
  const [selected,open]=useState(null);
  if(selected!==null)return <CustomerEditor id={selected.id} readOnly={selected.view} onClose={()=>open(null)} onDone={q.reload}/>;
  return <>
    <PageHeader eyebrow="Sales" title="Customers" description="Billing profiles and contact people.">
      {can('SALES_DOCUMENTS:CREATE')&&<Button icon={Plus} onClick={()=>open({id:''})}>New customer</Button>}
    </PageHeader>
    <Directory bulkDelete={can('SALES_DOCUMENTS:DELETE')?salesBulkDelete('customers',r=>r.name):undefined} query={q} columns={[{...columns[0],render:r=><button className={linkStyle} onClick={()=>open({id:r.id,view:true})}>{r.name}</button>},...columns.slice(1)]}
      placeholder="Search names, companies, email or phone" empty="No customers yet"
      filter={(r,s)=>[r.name,r.company,r.email,r.phone,r.mobile].join(' ').toLowerCase().includes(s)}
      actions={r=><Actions kind="customers" row={r} label={r.name} view={()=>open({id:r.id,view:true})} edit={()=>open({id:r.id})} removed={q.reload}/>}/>
  </>;
}
