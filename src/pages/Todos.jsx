import {useState} from 'react';
import {Check,Plus,RefreshCw,RotateCcw,Users} from 'lucide-react';
import {useAuth} from '../auth/AuthProvider';
import {useQuery} from '../hooks/useQuery';
import {useMutation} from '../hooks/useMutation';
import {get,post,put,patch} from '../services/helpers';
import {Button,ErrorState,Field,Input,PageHeader,Panel,QueryState,Textarea} from '../reusable/UI';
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

function TodoEditor({row,onClose,onDone}){
  const users=useQuery(signal=>get('/todos/users',undefined,signal),'todo-users');
  const options=users.data||[];
  const active=new Set(options.map(user=>user.id));
  return <RecordEditor
    title={row?'Update assignees':'Create to-do'}
    description="Only you and the people assigned can see this to-do. Leave it unassigned for a personal task."
    initial={{title:'',notes:'',dueOn:'',assigneeIds:(row?.assignees||[]).map(a=>a.id)}}
    saveLabel={row?'Save assignees':'Create to-do'} message={row?'Assignees updated':'To-do created'}
    onClose={onClose} onDone={onDone} disabled={!users.data}
    onSave={form=>{
      if(row)return put(`/todos/${row.id}/assignees`,{assigneeIds:form.assigneeIds.filter(id=>active.has(id))});
      const title=form.title.trim();
      if(!title)throw new Error('Enter a title.');
      return post('/todos',{...form,title,notes:form.notes.trim()||null,dueOn:form.dueOn||null});
    }}
    render={(form,set)=><>
      {!row&&<>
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
  const {user}=useAuth();
  const [completed,setCompleted]=useState(false);
  const [page,setPage]=useState(0);
  const [editor,setEditor]=useState(null);
  const mutation=useMutation();
  const query=useQuery(signal=>get('/todos',{completed,page},signal),`todos:${user.id}:${completed}:${page}`);
  const rows=query.data?.content||[];
  const lastPage=Math.max(0,(query.data?.totalPages||1)-1);
  function switchList(value){setCompleted(value);setPage(0);}
  function toggle(row){
    mutation.run(()=>patch(`/todos/${row.id}/completion`,{completed:!row.completed}),()=>{
      if(rows.length===1&&page>0)setPage(page-1);
      else query.reload();
    },row.completed?'To-do reopened':'To-do completed');
  }
  return <div className="space-y-4">
    <PageHeader title="To-do" description="Personal and shared tasks">
      <Button variant="secondary" icon={RefreshCw} onClick={query.reload}>Refresh</Button>
      <Button icon={Plus} onClick={()=>setEditor({})}>New to-do</Button>
    </PageHeader>
    {mutation.error&&<ErrorState error={mutation.error}/>}
    <Panel className="overflow-hidden">
      <div className="flex gap-2 border-b border-slate-200 p-3">
        {[false,true].map(value=><button key={String(value)} type="button" aria-pressed={completed===value} onClick={()=>switchList(value)}
          className={`rounded-lg px-3 py-2 text-sm font-semibold ${completed===value?'bg-brand-900 text-white':'text-slate-600 hover:bg-slate-100'}`}>
          {value?'Completed':'Open'}
        </button>)}
      </div>
      <QueryState query={query}>
        {!rows.length&&<p className="p-8 text-center text-sm text-slate-500">No {completed?'completed':'open'} to-dos.</p>}
        <ul className="divide-y divide-slate-100">
          {rows.map(row=><li key={row.id} className="flex flex-wrap items-start justify-between gap-4 p-4">
            <div className="min-w-[13rem] flex-1">
              <h2 className="break-words font-semibold text-ink">{row.title}</h2>
              {row.notes&&<p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-600">{row.notes}</p>}
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                {row.dueOn&&<span>Due {row.dueOn}</span>}
                {row.assignees.length?row.assignees.map(person=><span key={person.id} className="rounded-full bg-slate-100 px-2 py-1">{person.name}</span>)
                  :<span>Personal</span>}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {row.creatorId===user.id&&<Button variant="secondary" icon={Users} onClick={()=>setEditor({row})}>Assign users</Button>}
              <Button variant="secondary" icon={completed?RotateCcw:Check} disabled={mutation.busy} onClick={()=>toggle(row)}>
                {completed?'Reopen':'Complete'}
              </Button>
            </div>
          </li>)}
        </ul>
        {lastPage>0&&<div className="flex items-center justify-between gap-2 border-t border-slate-200 p-3">
          <Button variant="secondary" disabled={page===0} onClick={()=>setPage(page-1)}>Previous</Button>
          <span className="text-xs text-slate-500">{page+1} / {lastPage+1}</span>
          <Button variant="secondary" disabled={page>=lastPage} onClick={()=>setPage(page+1)}>Next</Button>
        </div>}
      </QueryState>
    </Panel>
    {editor&&<TodoEditor row={editor.row} onClose={()=>setEditor(null)} onDone={()=>{
      if(!editor.row)switchList(false);
      query.reload();
    }}/>}
  </div>;
}
