import {useId,useState} from 'react';
import {ChevronDown,FileText,Pencil,Plus} from 'lucide-react';
import api from '../services/apiClient';
import {get,post,put} from '../services/helpers';
import {useDepartments} from '../hooks/useDirectory';
import {useQuery} from '../hooks/useQuery';
import {useMutation} from '../hooks/useMutation';
import {Button,ErrorState,Field,Input,PageHeader,Panel,QueryState,Select,Textarea,inputClass} from '../reusable/UI';
import RecordEditor from '../reusable/RecordEditor';
import Modal from '../reusable/Modal';
import {dubaiInput} from '../utils/format';

const profileFields=[
  ['name','Full name',150],['email','Email',254,'email'],['phone','Phone',60,'tel']
];
const blank={name:'',email:'',phone:'',department:'',jobTitle:'',joinedOn:dubaiInput(Date.now()).slice(0,10),
  exitedOn:'',userId:'',notes:'',salary:'',currency:'AED'};

function DepartmentPicker({value,onChange}){
  const departments=useDepartments();
  const listId=useId();
  const [open,setOpen]=useState(false);
  const [search,setSearch]=useState('');
  const [active,setActive]=useState(-1);
  const names=[...new Set(departments.options.map(option=>option.label))];
  if(value&&!names.includes(value))names.unshift(value);
  const matches=names.filter(name=>name.toLowerCase().includes(search.trim().toLowerCase()));
  const choices=search.trim()?matches:['',...matches];
  const visible=open&&!departments.loading&&!departments.error;
  function pick(name){
    onChange(name);
    setOpen(false);
  }
  return <div className="relative min-w-0">
    <Field label="Department">
      <Input role="combobox" autoComplete="off" aria-autocomplete="list" aria-expanded={visible}
        aria-controls={visible?listId:undefined}
        aria-activedescendant={visible&&active>=0?listId+'-'+active:undefined}
        className={`${inputClass} pr-9`} placeholder={departments.loading?'Loading departments…':'Search departments'}
        disabled={departments.loading||!!departments.error} value={visible?search:value}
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
    {visible&&<div id={listId} role="listbox" aria-label="Departments"
      className="absolute z-30 mt-1 max-h-52 w-full overflow-auto rounded-lg border border-slate-200 bg-white p-1 shadow-float">
      {choices.map((name,index)=><button key={name} id={listId+'-'+index} role="option" tabIndex={-1} type="button"
        aria-selected={name===value} ref={node=>{if(node&&active===index)node.scrollIntoView({block:'nearest'});}}
        className={`block w-full rounded-md px-3 py-2 text-left text-sm hover:bg-brand-50 ${active===index?'bg-brand-50':''}`}
        onMouseDown={event=>event.preventDefault()} onClick={()=>pick(name)}>{name||'No department'}</button>)}
      {!matches.length&&<p className="px-3 py-2 text-sm text-slate-500">No matching departments.</p>}
    </div>}
    {departments.error&&<ErrorState error={departments.error} onRetry={departments.reload}/>}
  </div>;
}

function EmployeeEditor({row,close,saved}){
  const users=useQuery(signal=>get('/employees/users',undefined,signal),'employee-user-options');
  const initial=Object.fromEntries(Object.entries({...blank,...row?.details}).map(([key,value])=>[key,value??'']));
  const options=(users.data||[]).map(u=>({value:u.id,label:u.name}));
  if(row?.details.userId&&!options.some(o=>o.value===row.details.userId))options.push({value:row.details.userId,label:'Current linked account'});
  return <RecordEditor title={row?'Edit employee':'Add employee'} wide initial={initial} onClose={close} onDone={saved}
    onSave={form=>{
      const body={...form,name:form.name.trim(),email:form.email||null,userId:form.userId||null,
        exitedOn:form.exitedOn||null,salary:form.salary===''?null:form.salary,currency:form.currency.trim().toUpperCase()};
      if(!body.name)throw new Error('Enter an employee name.');
      return row?put(`/employees/${row.id}?version=${row.version}`,body):post('/employees',body);
    }}
    render={(form,set)=><>
      <div className="grid gap-3 sm:grid-cols-2">
        {profileFields.map(([key,label,maxLength,type='text'])=><Field key={key} key={key} label={label} required={key==='name'}>
          <Input type={type} maxLength={maxLength} required={key==='name'} value={form[key]} onChange={e=>set(key,e.target.value)}/>
        </Field>)}
        <DepartmentPicker value={form.department} onChange={name=>set('department',name)}/>
        <Field label="Job title"><Input maxLength={120} value={form.jobTitle} onChange={e=>set('jobTitle',e.target.value)}/></Field>
        <Field label="Sophidesk account" hint="Link an active user to give them self-service attendance.">
          <Select options={options} disabled={users.loading||!!users.error} placeholder="No linked account" value={form.userId} onChange={e=>set('userId',e.target.value)}/>
        </Field>
        <Field label="Joining date" required><Input required type="date" value={form.joinedOn} onChange={e=>set('joinedOn',e.target.value)}/></Field>
        <Field label="Exit date"><Input type="date" min={form.joinedOn} value={form.exitedOn} onChange={e=>set('exitedOn',e.target.value)}/></Field>
        <Field label="Monthly salary"><Input type="number" min="0" step="0.01" value={form.salary} onChange={e=>set('salary',e.target.value)}/></Field>
        <Field label="Currency" required><Input required maxLength={3} minLength={3} value={form.currency} onChange={e=>set('currency',e.target.value.toUpperCase())}/></Field>
      </div>
      {users.error&&<ErrorState error={users.error} onRetry={users.reload}/>}
      <Field label="Notes"><Textarea rows={3} maxLength={4000} value={form.notes} onChange={e=>set('notes',e.target.value)}/></Field>
    </>}/>;
}

function Documents({row,close}){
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
    <form onSubmit={upload} className="my-3 flex flex-wrap items-end gap-2">
      <Field label="Employee document" hint="PDF, PNG or JPEG up to 5 MB."><Input key={inputKey} type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={e=>setFile(e.target.files?.[0]||null)}/></Field>
      <Button type="submit" busy={mutation.busy} disabled={!file}>Upload</Button>
    </form>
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

export default function Employees(){
  const query=useQuery(signal=>get('/employees',undefined,signal),'employees');
  const [editor,setEditor]=useState(null);
  const [docs,setDocs]=useState(null);
  const [search,setSearch]=useState('');
  const rows=(query.data||[]).filter(e=>[e.details.name,e.details.department,e.details.jobTitle].join(' ').toLowerCase().includes(search.trim().toLowerCase()));
  return <div className="space-y-4">
    <PageHeader title="Employee Management" description="Employee records, payroll details and documents">
      <Button icon={Plus} onClick={()=>setEditor({})}>Add employee</Button>
    </PageHeader>
    <Panel className="overflow-hidden">
      <div className="border-b border-slate-200 p-3"><Input aria-label="Search employees" placeholder="Search employees" value={search} onChange={e=>setSearch(e.target.value)}/></div>
      <QueryState query={query}>
        {!rows.length&&<p className="p-6 text-center text-sm text-slate-500">No matching employees.</p>}
        <ul className="divide-y divide-slate-100">{rows.map(row=>{
          const d=row.details;
          return <li key={row.id} className="flex flex-wrap items-center justify-between gap-4 p-4">
            <div><h2 className="font-semibold">{d.name}</h2>
              <p className="text-sm text-slate-500">{[d.jobTitle,d.department,d.email,d.phone].filter(Boolean).join(' · ')}</p>
              <p className="mt-1 text-xs text-slate-600">Joined {d.joinedOn}{d.exitedOn?` · Exit ${d.exitedOn}`:''}{d.userId?' · Linked account':''}{d.salary!=null?` · ${d.currency} ${d.salary} monthly`:''}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" icon={FileText} onClick={()=>setDocs(row)}>Documents</Button>
              <Button variant="secondary" icon={Pencil} onClick={()=>setEditor({row})}>Edit</Button>
            </div>
          </li>;
        })}</ul>
      </QueryState>
    </Panel>
    {editor&&<EmployeeEditor row={editor.row} close={()=>setEditor(null)} saved={query.reload}/>}
    {docs&&<Documents row={docs} close={()=>setDocs(null)}/>}
  </div>;
}
