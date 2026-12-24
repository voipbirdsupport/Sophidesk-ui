import {useState} from 'react';
import {Users,Plus,Trash2,Save} from 'lucide-react';
import {useAssignmentOptions} from '../hooks/useDirectory';
import {useQuery} from '../hooks/useQuery';
import {useMutation} from '../hooks/useMutation';
import {get,put,del,allPages} from '../services/helpers';
import {integrations} from '../services/integrationService';
import {Button,Field,Input,Panel,PageHeader,QueryState,Select,ErrorState,IconButton} from '../reusable/UI';

const blank=()=>({groupId:'',name:'',agents:[{userId:'',phone:''}]});
export default function SupportGroups(){
  const accounts=useQuery(()=>allPages(integrations.list),'group-accounts');
  const rows=(accounts.data||[]).filter(r=>r.active&&r.provider==='WHATSAPP_CLOUD');
  const [choice,choose]=useState('');
  const account=rows.find(a=>a.id===choice)||rows[0];
  return <div className="space-y-4">
    <PageHeader title="WhatsApp groups" description="Connect a Meta Groups API group to your department and identify replies by each agent’s WhatsApp number."/>
    <QueryState query={accounts}><Panel className="p-5">
      {account?<Field label="WhatsApp Business account"><Select value={account.id} options={rows.map(a=>({value:a.id,label:a.name}))} onChange={e=>choose(e.target.value)}/></Field>:<p>Enable a WhatsApp Business integration first.</p>}
    </Panel></QueryState>
    {account&&<GroupList key={account.id} account={account}/>}
  </div>;
}
function GroupList({account}){
  const path='/support-groups/'+account.id;
  const groups=useQuery(s=>get(path,{},s),path);
  const users=useAssignmentOptions(account.departmentId);
  const [form,set]=useState(blank);
  const save=useMutation();
  const reset=()=>{set(blank());groups.reload();};
  const change=(index,patch)=>set({...form,agents:form.agents.map((a,i)=>i===index?{...a,...patch}:a)});
  const exists=groups.data?.some(g=>g.groupId===form.groupId);
  return <div className="grid items-start gap-4 lg:grid-cols-[17rem_minmax(0,1fr)]">
    <Panel className="space-y-2 p-3">
      <Button icon={Plus} className="w-full" onClick={()=>set(blank())}>Connect group</Button>
      <QueryState query={groups}>{groups.data?.map(g=><button key={g.groupId} onClick={()=>set(g)}
        className={'block w-full break-words rounded-lg p-3 text-left text-sm font-semibold '+(form.groupId===g.groupId?'bg-brand-50 text-brand-800':'hover:bg-slate-50')}>
        {g.name}<span className="block text-xs font-normal text-slate-500">{g.agents.length} mapped agents</span></button>)}</QueryState>
    </Panel>
    <Panel className="p-5"><form className="space-y-5" onSubmit={e=>{
      e.preventDefault();
      if(exists&&!window.confirm('Replace the saved mappings for this group?'))return;
      save.run(()=>put(path,form),reset,'Group mappings saved');
    }}>
      <h2 className="font-semibold">Group routing</h2>
      <p className="text-sm text-slate-600">Invite participants through WhatsApp first. This page links an existing group. Unmapped senders are treated as customers. When multiple tickets are active, quote the customer’s message to claim the right one.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Group name" required><Input required maxLength={100} value={form.name} onChange={e=>set({...form,name:e.target.value})}/></Field>
        <Field label="Meta group ID" required><Input required maxLength={150} value={form.groupId} onChange={e=>set({...form,groupId:e.target.value.trim()})}/></Field>
      </div>
      <div className="flex items-center gap-2"><Users size={18}/><h3 className="font-semibold">Department agents</h3></div>
      <QueryState query={users}>{form.agents.map((a,i)=><div key={i} className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]">
        <Field label="Agent"><Select required placeholder="Select agent" options={users.options} value={a.userId} onChange={e=>change(i,{userId:e.target.value})}/></Field>
        <Field label="WhatsApp number"><Input type="tel" required pattern="[+][1-9][0-9]{6,14}" value={a.phone} placeholder="+971…" onChange={e=>change(i,{phone:e.target.value.replace(/[ ()-]/g,'')})}/></Field>
        <IconButton title="Remove agent" icon={Trash2} disabled={form.agents.length===1} onClick={()=>set({...form,agents:form.agents.filter((_,n)=>n!==i)})}/>
      </div>)}</QueryState>
      {save.error&&<ErrorState error={save.error}/>}
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" icon={Plus} onClick={()=>set({...form,agents:[...form.agents,{userId:'',phone:''}]})}>Add agent</Button>
        {exists&&<Button variant="secondary" disabled={save.busy} onClick={()=>window.confirm('Stop routing this group? Tickets will remain.')&&save.run(()=>del(path+'/'+encodeURIComponent(form.groupId)),reset,'Group disconnected')}>Disconnect</Button>}
        <Button type="submit" className="ml-auto" busy={save.busy} icon={Save}>Save mappings</Button>
      </div>
    </form></Panel>
  </div>;
}
