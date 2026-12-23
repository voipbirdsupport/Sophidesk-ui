import {useState} from 'react';
import {Link} from 'react-router-dom';
import {Bot,Save,Trash2,Headphones} from 'lucide-react';
import {useQuery} from '../hooks/useQuery';
import {useMutation} from '../hooks/useMutation';
import {get,put,post,del,allPages} from '../services/helpers';
import {integrations} from '../services/integrationService';
import {Button,Check,Field,Input,Panel,PageHeader,QueryState,Select,Textarea,ErrorState} from '../reusable/UI';
import {ConfirmModal} from '../reusable/Modal';

const models={OPENAI:['gpt-4.1-mini','gpt-4.1','gpt-4o-mini'],XAI:['grok-4-1-fast-non-reasoning','grok-4'],GEMINI:['gemini-2.5-flash','gemini-2.5-pro']};
import {aiLabels as labels,aiPath} from '../utils/aiProviders';
const blank={provider:'OPENAI',model:models.OPENAI[0],instructions:'',enabled:false,catalog:false,revision:null};

export function Handoffs(){
  const q=useQuery(signal=>get('/prompts/handoffs',{},signal),'assistant-handoffs',true,15000);
  if(!q.data?.length)return null;
  return <Link role="status" title="Open the oldest unassigned assistant ticket" to={'/tickets/'+q.data[0]}
    className="inline-flex items-center gap-1 rounded-lg bg-brand-50 p-2 text-xs font-semibold text-brand-800">
    <Headphones size={16}/>{q.data.length}{q.data.length===100?'+':''}<span className="hidden md:inline">awaiting assignment</span>
  </Link>;
}

export default function Prompts(){
  const accounts=useQuery(()=>allPages(integrations.list),'prompt-accounts');
  const rows=(accounts.data||[]).filter(r=>r.provider==='WHATSAPP_CLOUD');
  const [choice,choose]=useState('');
  const id=choice||rows[0]?.id;
  const q=useQuery(signal=>get('/prompts/'+id,{},signal),'prompt:'+id,!!id);
  return <div className="space-y-4">
    <PageHeader title="Prompts" eyebrow="WhatsApp assistant" description="Answer customer questions and route support requests to your team."/>
    <QueryState query={accounts}>{rows.length?<Panel className="p-5">
      <Field label="WhatsApp account"><Select value={id} options={rows.map(r=>({value:r.id,label:r.name}))} onChange={e=>choose(e.target.value)}/></Field>
    </Panel>:<Link to="/integrations">Connect a WhatsApp account first</Link>}</QueryState>
    {id&&<QueryState query={q}>{q.data&&<Settings key={id+(q.data.revision||'')} id={id} saved={q.data} reload={q.reload}/>}</QueryState>}
  </div>;
}
function Settings({id,saved,reload}){
  const providers=useQuery(signal=>get(aiPath,{},signal),'prompt-providers');
  const [f,update]=useState({...blank,...saved});
  const active=providers.data?.find(p=>p.provider===f.provider)?.enabled;
  const [confirm,ask]=useState(false);
  const [question,type]=useState('');
  const [reply,show]=useState('');
  const op=useMutation();
  const path='/prompts/'+id;
  const set=(key,value)=>update({...f,[key]:value});
  return <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)]">
    <Panel className="space-y-4 p-5">
      <form className="space-y-4" onSubmit={e=>{e.preventDefault();op.run(()=>put(path,f),reload,'Prompt saved')}}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="AI provider"><Select options={Object.entries(labels).map(([value,label])=>({value,label}))} value={f.provider}
            onChange={e=>update({...f,provider:e.target.value,model:models[e.target.value][0],enabled:false})}/></Field>
          <Field label="Model or version"><Input list="versions" required pattern="[A-Za-z0-9._\-]+" maxLength={100} value={f.model} onChange={e=>set('model',e.target.value)}/></Field>
          <datalist id="versions">{models[f.provider].map(m=><option key={m} value={m}/>)}</datalist>
        </div>
        <p className="text-sm text-slate-500">{providers.loading?'Checking connection…':active?'Provider enabled. Use a model available to your account.':'Provider unavailable. Connect and enable your key first.'} <Link to="/integrations" className="font-semibold text-brand-700">Manage integrations</Link></p>
        <Field label="Public company details and reply instructions"><Textarea required maxLength={6000} rows={9} value={f.instructions}
          placeholder="Describe your business, opening hours and how to answer customers. Never include passwords or private information."
          onChange={e=>set('instructions',e.target.value)}/></Field>
        <Check checked={f.catalog} onChange={v=>set('catalog',v)}>Share inventory product names, rates and currencies with this provider and customers</Check>
        <Check disabled={!active&&!f.enabled} checked={f.enabled} onChange={v=>set('enabled',v)}>Enable automatic replies on this WhatsApp number</Check>
        <p className="text-xs text-slate-500">When enabled, new text chats use this prompt before registration. Recent messages go to the selected provider. An open ticket keeps the conversation with your team.</p>
        {op.error&&<ErrorState error={op.error}/>}
        <div className="flex justify-between gap-2"><Button type="submit" icon={Save} busy={op.busy}>Save prompt</Button>
          {saved.revision&&<Button variant="secondary" icon={Trash2} disabled={op.busy} onClick={()=>ask(true)}>Delete</Button>}</div>
      </form>
    </Panel>
    <Panel className="space-y-4 p-5">
      <h2 className="flex gap-2 font-semibold"><Bot/>Test saved prompt</h2>
      <p className="text-sm text-slate-500">Calls the provider using your saved settings. No WhatsApp message is sent.</p>
      <Textarea value={question} maxLength={1000} rows={4} placeholder="What products do you offer?" onChange={e=>type(e.target.value)}/>
      <Button disabled={!saved.revision||!question.trim()||!active||saved.provider!==f.provider} busy={op.busy} onClick={()=>{show('');op.run(()=>post(path+'/preview',{question}),r=>show(r.answer),'')}}>Preview reply</Button>
      {reply&&<p className="whitespace-pre-wrap break-words rounded-xl bg-brand-50 p-4 text-sm text-brand-900">{reply==='HANDOFF'?'This request would go to a human agent.':reply}</p>}
    </Panel>
    {confirm&&<ConfirmModal title="Delete prompt?" detail="This stops new AI replies and removes the saved instructions. Ticket history is preserved."
      busy={op.busy} error={op.error} onClose={()=>ask(false)} confirmText="Delete"
      onConfirm={()=>op.run(()=>del(path+'?revision='+saved.revision),reload,'Prompt deleted')}/>}
  </div>;
}
