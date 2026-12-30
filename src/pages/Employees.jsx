import {useEffect,useId,useState} from 'react';
import {ChevronDown,Coins,Eye,FileText,Pencil,Plus,Trash2,Landmark} from 'lucide-react';
import api from '../services/apiClient';
import {useAuth} from '../auth/AuthProvider';
import {del,get,post,put} from '../services/helpers';
import {useDepartments} from '../hooks/useDirectory';
import {useQuery} from '../hooks/useQuery';
import {useTableRows} from '../hooks/useTableRows';
import {useMutation} from '../hooks/useMutation';
import {Button,ErrorState,Field,IconButton,Input,PageHeader,QueryState,Select,Textarea,inputClass} from '../reusable/UI';
import RecordEditor from '../reusable/RecordEditor';
import DataTable from '../reusable/DataTable';
import Modal,{ConfirmModal} from '../reusable/Modal';
import uaeBanks from '../data/uaeBanks.json';
import {dubaiInput,initials} from '../utils/format';

const profileFields=[
  ['name','Full name',150],['email','Email',254,'email'],['phone','Phone',60,'tel']
];
const blank={name:'',email:'',phone:'',department:'',jobTitle:'',joinedOn:dubaiInput(Date.now()).slice(0,10),
  exitedOn:'',userId:'',notes:'',salary:'',currency:'AED',bankName:'',accountHolder:'',iban:''};

function SearchPicker({label,options,value,onChange,loading=false,disabled=false}){
  const listId=useId();
  const [open,setOpen]=useState(false);
  const [search,setSearch]=useState('');
  const [active,setActive]=useState(-1);
  const names=[...new Set(options)];
  if(value&&!names.includes(value))names.unshift(value);
  const matches=names.filter(name=>name.toLowerCase().includes(search.trim().toLowerCase()));
  const choices=search.trim()?matches:['',...matches];
  const visible=open&&!loading&&!disabled;
  function pick(name){
    onChange(name);
    setOpen(false);
  }
  return <div className="relative min-w-0">
    <Field label={label}>
      <Input role="combobox" autoComplete="off" aria-autocomplete="list" aria-expanded={visible}
        aria-controls={visible?listId:undefined}
        aria-activedescendant={visible&&active>=0?listId+'-'+active:undefined}
        className={`${inputClass} pr-9`} placeholder={loading?'Loading…':`Search ${label.toLowerCase()}`}
        disabled={loading||disabled} value={visible?search:value}
        onFocus={()=>{setSearch('');setActive(-1);setOpen(true);}}
        onClick={()=>{if(!open){setSearch('');setActive(-1);setOpen(true);}}}
        onBlur={()=>setOpen(false)}
        onChange={event=>{setSearch(event.target.value);setActive(-1);setOpen(true);}}
        onKeyDown={event=>{
          if(event.key==='Escape'&&visible){
            event.preventDefault();
            setOpen(false);
          }
          if(event.key==='ArrowDown'||event.key==='ArrowUp'){
            event.preventDefault();
            if(!visible){setSearch('');setOpen(true);setActive(0);}
            else if(choices.length)setActive(event.key==='ArrowDown'?Math.min(active+1,choices.length-1):Math.max(active-1,0));
          }
          if(event.key==='Enter'&&visible){
            event.preventDefault();
            if(active>=0&&active<choices.length)pick(choices[active]);
            else if(search.trim()&&choices.length===1)pick(choices[0]);
          }
        }}/>
    </Field>
    <ChevronDown size={16} className="pointer-events-none absolute right-3 top-9 text-slate-400"/>
    {visible&&<div id={listId} role="listbox" aria-label={label}
      className="absolute z-30 mt-1 max-h-52 w-full overflow-auto rounded-lg border border-slate-200 bg-white p-1 shadow-float">
      {choices.map((name,index)=><button key={name} id={listId+'-'+index} role="option" tabIndex={-1} type="button"
        aria-selected={name===value} ref={node=>{if(node&&active===index)node.scrollIntoView({block:'nearest'});}}
        className={`block w-full rounded-md px-3 py-2 text-left text-sm hover:bg-brand-50 ${active===index?'bg-brand-50':''}`}
        onMouseDown={event=>event.preventDefault()} onClick={()=>pick(name)}>{name||'None'}</button>)}
      {!matches.length&&<p className="px-3 py-2 text-sm text-slate-500">No matches.</p>}
    </div>}
  </div>;
}

function DepartmentPicker({value,onChange}){
  const departments=useDepartments();
  return <div>
    <SearchPicker label="Department" options={departments.options.map(option=>option.label)} value={value}
      onChange={onChange} loading={departments.loading} disabled={!!departments.error}/>
    {departments.error&&<ErrorState error={departments.error} onRetry={departments.reload}/>}
  </div>;
}

const maxPhotoSize=2*1024*1024;

function encodePhoto(file){
  if(file.size>maxPhotoSize||!file.size)throw new Error('Choose a photo up to 2 MB.');
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(String(reader.result).split(',')[1]);
    reader.onerror=()=>reject(new Error('Could not read the photo.'));
    reader.onabort=()=>reject(new Error('Photo upload was cancelled.'));
    reader.readAsDataURL(file);
  });
}

function EmployeeEditor({row,close,saved}){
  const users=useQuery(signal=>get('/employees/users',undefined,signal),'employee-user-options');
  const initial=Object.fromEntries(Object.entries({...blank,...row?.details}).map(([key,value])=>[key,value??'']));
  const options=(users.data||[]).map(u=>({value:u.id,label:u.name}));
  if(row?.details.userId&&!options.some(o=>o.value===row.details.userId))options.push({value:row.details.userId,label:'Current linked account'});
  return <RecordEditor title={row?'Edit employee':'Add employee'} wide initial={initial} onClose={close} onDone={saved}
    onSave={async form=>{
      const {bankName,accountHolder,iban,photo,...details}=form;
      const bankDetails=bankName||accountHolder.trim()||iban.trim()?{bank:bankName,accountHolder,iban}:null;
      if(bankDetails&&(!bankName||!accountHolder.trim()||!iban.trim()))throw new Error('Provide the bank, account holder and IBAN together.');
      const body={...details,bankDetails,name:form.name.trim(),email:form.email||null,userId:form.userId||null,
        exitedOn:form.exitedOn||null,salary:form.salary===''?null:form.salary,currency:form.currency.trim().toUpperCase()};
      if(!body.name)throw new Error('Enter an employee name.');
      if(photo)body.photo=await encodePhoto(photo);
      return row?put(`/employees/${row.id}?version=${row.version}`,body):post('/employees',body);
    }}
    render={(form,set,setForm)=><>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Field label="Sophidesk account" hint="Link a user for self-service attendance. Available account details fill empty fields.">
            <Select options={options} disabled={users.loading||!!users.error} placeholder="No linked account" value={form.userId}
              onChange={event=>{
                const userId=event.target.value;
                const account=users.data?.find(user=>user.id===userId);
                setForm(current=>{
                  const previous=users.data?.find(user=>user.id===current.userId);
                  const next={...current,userId};
                  for(const field of ['name','email','phone','department']){
                    if(!current[field]||(!row&&previous?.[field]===current[field]))next[field]=account?.[field]||'';
                  }
                  return next;
                });
              }}/>
          </Field>
        </div>
        {profileFields.map(([key,label,maxLength,type='text'])=><Field key={key} label={label} required={key==='name'}>
          <Input type={type} maxLength={maxLength} required={key==='name'} value={form[key]} onChange={e=>set(key,e.target.value)}/>
        </Field>)}
        <DepartmentPicker value={form.department} onChange={name=>set('department',name)}/>
        <Field label="Job title"><Input maxLength={120} value={form.jobTitle} onChange={e=>set('jobTitle',e.target.value)}/></Field>
        <Field label="Joining date" required><Input required type="date" value={form.joinedOn} onChange={e=>set('joinedOn',e.target.value)}/></Field>
        <Field label="Exit date"><Input type="date" min={form.joinedOn} value={form.exitedOn} onChange={e=>set('exitedOn',e.target.value)}/></Field>
        <Field label="Monthly salary"><Input type="number" min="0" step="0.01" value={form.salary} onChange={e=>set('salary',e.target.value)}/></Field>
        <Field label="Currency" required><Input required maxLength={3} minLength={3} value={form.currency} onChange={e=>set('currency',e.target.value.toUpperCase())}/></Field>
      </div>
      {users.error&&<ErrorState error={users.error} onRetry={users.reload}/>}
      <Field label="Employee photo" hint={row?'Choose a PNG or JPEG up to 2 MB to replace the current photo.':'Optional. PNG or JPEG, up to 2 MB.'}>
        <Input type="file" accept="image/png,image/jpeg,.png,.jpg,.jpeg"
          onChange={event=>set('photo',event.target.files?.[0]||null)}/>
      </Field>
      <section className="space-y-3 rounded-lg border border-slate-200 p-3">
        <h3 className="font-semibold">Bank details</h3>
        {row&&<p className="text-sm text-slate-500">Fill in all three fields to replace the saved bank details.</p>}
        <div className="grid gap-3 sm:grid-cols-2">
          <SearchPicker label="Bank" options={uaeBanks} value={form.bankName} onChange={name=>set('bankName',name)}/>
          <Field label="Account holder"><Input maxLength={150} value={form.accountHolder} onChange={event=>set('accountHolder',event.target.value)}/></Field>
          <div className="sm:col-span-2">
            <Field label="UAE IBAN"><Input maxLength={45} autoComplete="off" value={form.iban} onChange={event=>set('iban',event.target.value)}/></Field>
          </div>
        </div>
      </section>
      <Field label="Notes"><Textarea rows={3} maxLength={4000} value={form.notes} onChange={e=>set('notes',e.target.value)}/></Field>
    </>}/>;
}

function SalaryIncrements({row,close,saved,editable}){
  const path=`/employees/${row.id}/salary-increments`;
  const query=useQuery(signal=>get(path,undefined,signal),path);
  const mutation=useMutation();
  const today=dubaiInput(Date.now()).slice(0,10);
  const lastDay=row.details.exitedOn&&row.details.exitedOn<today?row.details.exitedOn:today;
  const [amount,setAmount]=useState('');
  const [effectiveOn,setEffectiveOn]=useState(lastDay);
  const salary=row.details.salary;
  const canAdd=editable&&salary!=null&&row.details.joinedOn<=lastDay;
  const pay=(value,currency)=>`${currency} ${Number(value).toLocaleString('en',{minimumFractionDigits:2,maximumFractionDigits:2})}`;
  return <Modal title={`Salary increments · ${row.details.name}`} wide onClose={close} busy={mutation.busy}>
    <div className="space-y-4">
      <p className="text-sm">Current monthly salary <strong>{salary==null?'Not set':pay(salary,row.details.currency)}</strong></p>
      {canAdd&&<form className="space-y-3 rounded-lg border border-slate-200 p-3" onSubmit={event=>{
        event.preventDefault();
        mutation.run(()=>post(`${path}?version=${row.version}`,{amount,effectiveOn}),()=>{
          saved();
          close();
        },'Salary increment recorded');
      }}>
        <p className="text-sm text-slate-600">Saving adds the increment to the current monthly salary.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={`Increase amount (${row.details.currency})`} required>
            <Input type="number" min="0.01" max="99999999999999.99" step="0.01" required value={amount} onChange={event=>setAmount(event.target.value)}/>
          </Field>
          <Field label="Effective date (GST)" required>
            <Input type="date" min={row.details.joinedOn} max={lastDay} required value={effectiveOn} onChange={event=>setEffectiveOn(event.target.value)}/>
          </Field>
        </div>
        {mutation.error&&<ErrorState error={mutation.error}/>}
        <Button type="submit" busy={mutation.busy}>Record increment</Button>
      </form>}
      {salary==null&&<p className="text-sm text-slate-500">Set a monthly salary in the employee record to add an increment.</p>}
      <div>
        <h3 className="mb-2 font-semibold">Increment history</h3>
        <QueryState query={query}>
          {query.data?.length===0&&<p className="text-sm text-slate-500">No salary increments recorded.</p>}
          <ul className="divide-y divide-slate-100">
            {query.data?.map(entry=><li key={entry.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
              <div><strong>+{pay(entry.amount,entry.currency)}</strong><p className="text-slate-600">Effective {entry.effectiveOn}</p></div>
              <p className="text-slate-600">{pay(entry.previousSalary,entry.currency)} → {pay(entry.newSalary,entry.currency)}</p>
            </li>)}
          </ul>
        </QueryState>
      </div>
    </div>
  </Modal>;
}

function Documents({row,close,editable}){
  const query=useQuery(signal=>get(`/employees/${row.id}/documents`,undefined,signal),`employee-documents:${row.id}`);
  const mutation=useMutation();
  const [file,setFile]=useState(null);
  const [inputKey,setInputKey]=useState(0);
  function upload(event){
    event.preventDefault();
    if(!file)return;
    mutation.run(()=>{
      if(file.size>5*1024*1024)throw new Error('Choose a file up to 5 MB.');
      const data=new FormData();data.append('file',file);
      return api.post(`/employees/${row.id}/documents`,data);
    },()=>{setFile(null);setInputKey(n=>n+1);query.reload();},'Document uploaded');
  }
  function download(document){
    mutation.run(async()=>{
      const response=await api.get(`/employees/${row.id}/documents/${document.id}`,{responseType:'blob'});
      const url=URL.createObjectURL(response.data);
      const anchor=window.document.createElement('a');
      anchor.href=url;anchor.download=document.filename;
      window.document.body.append(anchor);anchor.click();anchor.remove();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
    },undefined,null);
  }
  return <Modal title={`Documents · ${row.details.name}`} onClose={close} busy={mutation.busy}>
    {mutation.error&&<ErrorState error={mutation.error}/>}
    {editable&&<form onSubmit={upload} className="my-3 flex flex-wrap items-end gap-2">
      <Field label="Employee document" hint="PDF, PNG or JPEG up to 5 MB."><Input key={inputKey} type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={e=>setFile(e.target.files?.[0]||null)}/></Field>
      <Button type="submit" busy={mutation.busy} disabled={!file}>Upload</Button>
    </form>}
    <QueryState query={query}>
      <ul className="divide-y divide-slate-100">
        {query.data?.map(item=><li key={item.id} className="flex items-center justify-between gap-3 py-2 text-sm">
          <span className="min-w-0 break-all">{item.filename}</span>
          <Button variant="secondary" disabled={mutation.busy} onClick={()=>download(item)}>Download</Button>
        </li>)}
      </ul>
      {query.data?.length===0&&<p className="text-sm text-slate-500">No documents uploaded.</p>}
    </QueryState>
  </Modal>;
}

function EmployeePhoto({id,name}){
  const query=useQuery(signal=>api.get(`/employees/${id}/photo`,{responseType:'blob',signal})
    .then(response=>response.data),`employee-photo:${id}`);
  const [url,setUrl]=useState('');
  useEffect(()=>{
    const next=query.data?.size?URL.createObjectURL(query.data):'';
    setUrl(next);
    return ()=>{if(next)URL.revokeObjectURL(next);};
  },[query.data]);
  return <div className="mb-5">
    {url?<img src={url} alt={`Photo of ${name}`} className="h-24 w-24 rounded-xl border border-slate-200 object-cover"
      onError={()=>setUrl('')}/>
      :<div className="grid h-24 w-24 place-items-center rounded-xl bg-brand-50 text-2xl font-semibold text-brand-700" aria-hidden="true">
        {initials(name)}
      </div>}
  </div>;
}

function EmployeeDetails({row,close,showBank}){
  const details=row.details;
  const fields=[
    ['Email',details.email],['Phone',details.phone],['Department',details.department],
    ['Job title',details.jobTitle],['Joining date',details.joinedOn],['Exit date',details.exitedOn],
    ['Sophidesk account',details.userId?'Linked':'Unlinked'],
    ['Monthly salary',details.salary==null?null:`${details.currency} ${details.salary}`],
    ['Notes',details.notes],
  ];
  return <Modal title={details.name} onClose={close}>
    <EmployeePhoto id={row.id} name={details.name}/>
    <dl className="grid gap-4 sm:grid-cols-2">
      {fields.map(([name,value])=><div key={name} className={name==='Notes'?'sm:col-span-2':''}>
        <dt className="text-sm font-semibold">{name}</dt>
        <dd className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-600">{value||'—'}</dd>
      </div>)}
    </dl>
    <Button className="mt-4" icon={Landmark} variant="secondary" onClick={showBank}>View bank details</Button>
  </Modal>;
}

function EmployeeBankDetails({row,close}){
  const query=useQuery(signal=>get(`/employees/${row.id}/bank-details`,undefined,signal),`employee-bank:${row.id}`);
  return <Modal title={`Bank details · ${row.details.name}`} onClose={close}>
    <QueryState query={query}>
      {query.data?.iban?<dl className="space-y-3 text-sm">
        <div><dt className="font-semibold">Bank</dt><dd>{query.data.bank}</dd></div>
        <div><dt className="font-semibold">Account holder</dt><dd>{query.data.accountHolder}</dd></div>
        <div><dt className="font-semibold">IBAN</dt><dd className="break-all font-mono">{query.data.iban}</dd></div>
      </dl>:<p className="text-sm text-slate-500">No bank details saved.</p>}
    </QueryState>
  </Modal>;
}

export default function Employees(){
  const {can}=useAuth();
  const editable=can('EMPLOYEES:UPDATE');
  const removable=can('EMPLOYEES:DELETE');
  const query=useQuery(signal=>get('/employees',undefined,signal),'employees');
  const [editor,setEditor]=useState(null);
  const [view,setView]=useState(null);
  const [bank,setBank]=useState(null);
  const [removing,setRemoving]=useState(null);
  const deletion=useMutation();
  const [docs,setDocs]=useState(null);
  const [salary,setSalary]=useState(null);
  const table=useTableRows(query.data||[],({details})=>
    [details.name,details.department,details.jobTitle,details.email].join(' '));
  return <div className="space-y-4">
    <PageHeader title="Employee Management" description="Employee records, payroll details and documents">
      {can('EMPLOYEES:CREATE')&&<Button icon={Plus} onClick={()=>setEditor({})}>Add employee</Button>}
    </PageHeader>
    <DataTable bulkDelete={removable?{remove:row=>del(`/employees/${row.id}?version=${row.version}`),label:row=>row.details.name,detail:'Selected employees will be unlinked and removed from the employee list. Historical records are retained.'}:undefined} query={query} rows={table.rows} pager={table.pager} pageInfo={table.pageInfo} emptyTitle="No matching employees" emptyDetail="Add an employee or change the search."
      toolbar={<div className="w-full sm:max-w-sm"><Input aria-label="Search employees" placeholder="Search employees"
        value={table.search} onChange={event=>table.setSearch(event.target.value)}/></div>}
      columns={[
        {key:'name',label:'Employee',render:({details})=><strong>{details.name}</strong>},
        {key:'department',label:'Department',render:({details})=>details.department||'—'},
        {key:'jobTitle',label:'Job title',render:({details})=>details.jobTitle||'—'},
        {key:'joinedOn',label:'Joining date',render:({details})=>details.joinedOn},
        {key:'exitedOn',label:'Exit date',render:({details})=>details.exitedOn||'—'},
      ]}
      actions={row=><>
        <IconButton icon={Eye} title="View employee" onClick={()=>setView(row)}/>
        {editable&&<IconButton icon={Pencil} title="Edit employee" onClick={()=>setEditor({row})}/>}
        <IconButton icon={Coins} title="Salary increments" onClick={()=>setSalary(row)}/>
        <IconButton icon={FileText} title="Documents" onClick={()=>setDocs(row)}/>
        {removable&&<IconButton icon={Trash2} title="Delete employee" onClick={()=>{deletion.clear();setRemoving(row);}}/>}
      </>}
    />
    {view&&<EmployeeDetails row={view} close={()=>setView(null)} showBank={()=>{setBank(view);setView(null);}}/>}
    {bank&&<EmployeeBankDetails row={bank} close={()=>setBank(null)}/>}
    {removing&&<ConfirmModal title="Delete employee?" detail={`Remove ${removing.details.name} from Employee Management and unlink their account. Historical records are retained.`}
      confirmText="Delete" busy={deletion.busy} error={deletion.error} onClose={()=>setRemoving(null)}
      onConfirm={()=>deletion.run(()=>del(`/employees/${removing.id}?version=${removing.version}`),()=>{
        setRemoving(null);
        query.reload();
      },'Employee deleted')}/>}
    {editor&&<EmployeeEditor row={editor.row} close={()=>setEditor(null)} saved={query.reload}/>}
    {salary&&<SalaryIncrements editable={editable} row={salary} close={()=>setSalary(null)} saved={query.reload}/>}
    {docs&&<Documents editable={editable} row={docs} close={()=>setDocs(null)}/>}
  </div>;
}
