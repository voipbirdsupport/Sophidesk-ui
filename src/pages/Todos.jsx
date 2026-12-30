import {useState} from 'react';
import {useSearchParams} from 'react-router-dom';
import {Check,Pencil,Plus,Trash2,RefreshCw,RotateCcw,Users} from 'lucide-react';
import {useAuth} from '../auth/AuthProvider';
import {usePage,useQuery} from '../hooks/useQuery';
import {useMutation} from '../hooks/useMutation';
import {del,get,post,put,patch} from '../services/helpers';
import {Button,ErrorState,Field,IconButton,Input,PageHeader,Textarea} from '../reusable/UI';
import DataTable from '../reusable/DataTable';
import {ConfirmModal} from '../reusable/Modal';
import RecordEditor from '../reusable/RecordEditor';

function PeoplePicker({users,value,onChange}){
  const [search,setSearch]=useState('');
  const matching=users.filter(user=>user.name.toLowerCase().includes(search.trim().toLowerCase()));
  return <div className="space-y-2">
    <Input aria-label="Search users" placeholder="Search users" value={search} onChange={e=>setSearch(e.target.value)}/>
    <div role="group" aria-label="Choose assignees" className="max-h-48 overflow-auto rounded-lg border border-slate-200 p-2">
      {matching.map(user=><label key={user.id} className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-slate-50">
        <input type="checkbox" checked={value.includes(user.id)} disabled={value.length>=50&&!value.includes(user.id)}
          onChange={e=>onChange(e.target.checked?[...value,user.id]:value.filter(id=>id!==user.id))}/>
        {user.name}
      </label>)}
      {!matching.length&&<p className="p-2 text-sm text-slate-500">No matching users.</p>}
    </div>
    <p className="text-xs text-slate-500">{value.length} selected</p>
  </div>;
}

function TodoEditor({row,edit,onClose,onDone}){
  const assignOnly=!!row&&!edit;
  const users=useQuery(signal=>get('/todos/users',undefined,signal),'todo-users');
  const options=users.data||[];
  const active=new Set(options.map(user=>user.id));
  return <RecordEditor
    title={assignOnly?'Update assignees':row?'Edit to-do':'Create to-do'}
    description="Only the creator, assigned users, and Super Admins can see this to-do."
    initial={{title:row?.title||'',notes:row?.notes||'',dueOn:row?.dueOn||'',assigneeIds:(row?.assignees||[]).map(a=>a.id)}}
    saveLabel={assignOnly?'Save assignees':row?'Save changes':'Create to-do'} message={assignOnly?'Assignees updated':row?'To-do updated':'To-do created'}
    onClose={onClose} onDone={onDone} disabled={!users.data}
    onSave={form=>{
      if(assignOnly)return put(`/todos/${row.id}/assignees`,{assigneeIds:form.assigneeIds.filter(id=>active.has(id))});
      const title=form.title.trim();
      if(!title)throw new Error('Enter a title.');
      const body={...form,title,notes:form.notes.trim()||null,dueOn:form.dueOn||null};
      return row?put(`/todos/${row.id}`,body):post('/todos',body);
    }}
    render={(form,set)=><>
      {!assignOnly&&<>
        <Field label="Title" required><Input required maxLength={250} value={form.title} onChange={e=>set('title',e.target.value)}/></Field>
        <Field label="Notes"><Textarea rows={3} maxLength={4000} value={form.notes} onChange={e=>set('notes',e.target.value)}/></Field>
        <Field label="Due date"><Input type="date" value={form.dueOn} onChange={e=>set('dueOn',e.target.value)}/></Field>
      </>}
      {users.loading&&<p className="text-sm text-slate-500">Loading users…</p>}
      {users.error&&<ErrorState error={users.error} onRetry={users.reload}/>}
      {users.data&&<PeoplePicker users={options} value={form.assigneeIds.filter(id=>active.has(id))} onChange={ids=>set('assigneeIds',ids)}/>}
    </>}/>;
}

export default function Todos(){
  const {user,admin,can}=useAuth();
  const [params,setParams]=useSearchParams();
  const completed=params.get('completed')==='true';
  const pager=usePage();
  const [pageView,setPageView]=useState(completed);
  if(pageView!==completed){
    setPageView(completed);
    pager.reset();
  }
  const {page,size,setPage}=pager;
  const [editor,setEditor]=useState(null);
  const [removing,setRemoving]=useState(null);
  const deletion=useMutation();
  const mutation=useMutation();
  const query=useQuery(signal=>get('/todos',{completed,page,size},signal),`todos:${user.id}:${completed}:${page}:${size}`);
  const rows=query.data?.content||[];
  function switchList(value){
    setParams(value?{completed:'true'}:{});
    setPage(0);
  }
  function toggle(row){
    mutation.run(()=>patch(`/todos/${row.id}/completion`,{completed:!row.completed}),()=>{
      if(rows.length===1&&page>0)setPage(page-1);
      else query.reload();
    },row.completed?'To-do reopened':'To-do completed');
  }
  return <div className="space-y-4">
    <PageHeader title="To-do" description="Personal and shared tasks">
      <Button variant="secondary" icon={RefreshCw} onClick={query.reload}>Refresh</Button>
      {can('TODOS:CREATE')&&<Button icon={Plus} onClick={()=>setEditor({})}>New to-do</Button>}
    </PageHeader>
    {mutation.error&&<ErrorState error={mutation.error}/>}
    <DataTable bulkDelete={admin?{remove:row=>del(`/todos/${row.id}`),label:row=>row.title,detail:'This permanently deletes the selected to-dos and clears their assignments.'}:undefined}
      query={query} pager={pager}
      emptyTitle={completed?'No completed to-dos':'No open to-dos'}
      emptyDetail={completed?'Completed tasks will appear here.':'Create a to-do to get started.'}
      toolbar={[false,true].map(value=><button key={String(value)} type="button" aria-pressed={completed===value} onClick={()=>switchList(value)}
        className={`rounded-lg px-3 py-2 text-sm font-semibold ${completed===value?'bg-brand-900 text-white':'text-slate-600 hover:bg-slate-100'}`}>
        {value?'Completed':'Open'}
      </button>)}
      columns={[
        {key:'title',label:'To-do',cellClass:'max-w-md',render:row=><div className="min-w-0">
          <strong className="break-words">{row.title}</strong>
          {row.notes&&<p className="mt-1 whitespace-pre-wrap break-words text-sm font-normal text-slate-600">{row.notes}</p>}
        </div>},
        {key:'creatorName',label:'Created by',render:row=>row.creatorName||'—'},
        {key:'dueOn',label:'Due date',cellClass:'whitespace-nowrap tabular-nums'},
        {key:'assignees',label:'Assigned users',render:row=>row.assignees.length?<div className="flex flex-wrap gap-1">
          {row.assignees.map(person=><span key={person.id} className="rounded-full bg-slate-100 px-2 py-1 text-xs">{person.name}</span>)}
        </div>:<span>Personal</span>},
      ]}
      actions={row=><>
        {admin&&<>
          <IconButton icon={Pencil} title="Edit to-do" onClick={()=>setEditor({row,edit:true})}/>
          <IconButton icon={Trash2} title="Delete to-do" onClick={()=>{deletion.clear();setRemoving(row);}}/>
        </>}
        {!admin&&can('TODOS:UPDATE')&&row.creatorId===user.id&&<IconButton icon={Users} title="Assign users" onClick={()=>setEditor({row})}/>}
        {can('TODOS:UPDATE')&&<IconButton icon={row.completed?RotateCcw:Check} title={row.completed?'Reopen':'Complete'}
          disabled={mutation.busy} onClick={()=>toggle(row)}/>}
      </>}
    />
    {editor&&<TodoEditor row={editor.row} edit={editor.edit} onClose={()=>setEditor(null)} onDone={()=>{
      if(!editor.row)switchList(false);
      query.reload();
    }}/>}
    {removing&&<ConfirmModal title="Delete to-do?" detail={removing.title} confirmText="Delete"
      busy={deletion.busy} error={deletion.error} onClose={()=>setRemoving(null)}
      onConfirm={()=>deletion.run(()=>del(`/todos/${removing.id}`),()=>{
        setRemoving(null);
        if(rows.length===1&&page>0)setPage(page-1);
        else query.reload();
      },'To-do deleted')}/>}
  </div>;
}
