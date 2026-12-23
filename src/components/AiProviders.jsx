import {useState} from 'react';
import {Link} from 'react-router-dom';
import {Bot,KeyRound,Pencil,Trash2,Plus} from 'lucide-react';
import {Button,Check,Field,IconButton,Input,Panel,QueryState,Select,StatusBadge} from '../reusable/UI';
import RecordEditor from '../reusable/RecordEditor';
import {ConfirmModal} from '../reusable/Modal';
import {useMutation} from '../hooks/useMutation';
import {get,put,del} from '../services/helpers';
import {aiLabels,aiPath,protectKey} from '../utils/aiProviders';

export function AiEditor({row,close,done}){
  const name=aiLabels[row.provider];
  const required=!row.configured||row.serverManaged;
  return <RecordEditor title={(row.configured?'Edit ':'Connect ')+name}
    description="One key is shared by this workspace’s WhatsApp prompts for this provider."
    initial={{key:'',enabled:row.enabled}} onClose={close} onDone={done}
    saveLabel={row.configured?'Save changes':'Save connection'}
    onSave={async f=>{
      const secret=f.key.trim();
      if(required&&!secret)throw new Error('Enter your API key.');
      let envelope=null;
      if(secret){
        if(!window.isSecureContext||!crypto.subtle)throw new Error('Use HTTPS to enter an API key.');
        const {publicKey}=await get(aiPath+'/transport');
        envelope=await protectKey(publicKey,row.provider,row.revision,f.enabled,secret);
      }
      return put(aiPath+'/'+row.provider,{revision:row.revision??null,enabled:f.enabled,envelope});
    }}
    render={(f,set)=><>
      <Field label="Provider"><Select disabled options={[{label:name,value:row.provider}]} value={row.provider}/></Field>
      <Field label="API key" required={required} hint={required?'Enter the key issued by your provider.':'Leave blank to keep the stored key. Enter a new key to replace it.'}>
        <Input type="password" autoComplete="new-password" spellCheck={false} required={required} minLength={8} maxLength={2048}
          placeholder={required?'Paste API key':'Key stored securely'} value={f.key} onChange={e=>set('key',e.target.value)}/>
      </Field>
      <Check checked={f.enabled} onChange={v=>set('enabled',v)}>Enable this provider for Prompts</Check>
      <p className="text-xs text-slate-500">{f.enabled?'Active prompts can use this key immediately. Provider usage may incur charges.':'Disabling the provider also disables automatic replies for its prompts. Re-enable those separately in Prompts.'}</p>
    </>}/>;
}

export function AiProviders({query,edit}){
  const [removing,remove]=useState(null);
  const op=useMutation();
  return <section className="space-y-3">
    <h2 className="text-base font-bold text-ink">AI providers</h2>
    <QueryState query={query}><div className="grid gap-3 lg:grid-cols-3">
      {query.data?.map(row=><Panel key={row.provider} className="flex flex-col">
        <div className="flex flex-wrap items-center justify-between gap-2 p-4">
          <div className="flex items-center gap-3"><span className="rounded-xl bg-brand-50 p-3 text-brand-700"><Bot size={20}/></span>
            <div><h3 className="text-sm font-bold">{aiLabels[row.provider]}</h3>
            <p className="flex items-center gap-1 text-xs text-slate-500"><KeyRound size={12}/>{row.serverManaged?'Server key':row.configured?'Key saved':'No API key'}</p></div>
          </div>{row.configured&&<StatusBadge value={row.enabled?'ACTIVE':'INACTIVE'}/>}
        </div>
        <div className="mt-auto flex items-center justify-end gap-1 border-t px-3 py-2">
          {row.enabled&&<Link className="mr-auto px-2 text-sm font-semibold text-brand-700" to="/prompts">Set up prompts</Link>}
          <Button variant="ghost" icon={row.configured?Pencil:Plus} onClick={()=>edit(row.provider)}>{row.configured?'Edit':'Connect'}</Button>
          {row.configured&&<IconButton title={'Delete '+aiLabels[row.provider]} icon={Trash2} onClick={()=>{op.clear();remove(row)}}/>}
        </div>
      </Panel>)}
    </div></QueryState>
    {removing&&<ConfirmModal title={'Disconnect '+aiLabels[removing.provider]+'?'}
      detail={'Disable linked prompts and remove the saved key. '+(removing.serverManaged?'The server environment key will be ignored. ':'')+'This does not revoke the key with the provider.'}
      confirmText="Disconnect" onClose={()=>remove(null)} busy={op.busy} error={op.error}
      onConfirm={()=>op.run(()=>del(aiPath+'/'+removing.provider+(removing.revision?'?revision='+removing.revision:'')),()=>{remove(null);query.reload()},'AI provider disconnected')}/>}
  </section>;
}
