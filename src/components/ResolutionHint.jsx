import {useState} from 'react';
import {Sparkles} from 'lucide-react';
import {Button,ErrorState,Panel} from '../reusable/UI';
import {post} from '../services/helpers';
import {useMutation} from '../hooks/useMutation';

export default function ResolutionHint({ticketId}){
  const query=useMutation();
  const [hint,setHint]=useState(null);
  function check(){
    setHint(null);
    query.run(()=>post('/tickets/'+ticketId+'/resolution-hint',{}),setHint,null);
  }
  return <Panel className="p-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 className="text-sm font-semibold text-ink">Similar fixes</h2>
        <p className="mt-1 text-xs text-slate-500">Staff only · Based on your department’s resolution notes</p>
      </div>
      <Button variant="secondary" icon={Sparkles} busy={query.busy} onClick={check}>
        {hint?'Check again':'Get fix hint'}
      </Button>
    </div>
    {query.error&&<ErrorState error={query.error}/>}
    {hint&&<div role="status" className="mt-3 rounded-lg bg-brand-50 p-3 text-sm text-brand-900">
      <strong>{{AI:'AI suggestion',LOCAL:'Keyword match · AI unavailable',NONE:'No suggestion'}[hint.source]}</strong>
      <p className="mt-1 whitespace-pre-wrap break-words">{hint.text}</p>
      {hint.source!=='NONE'&&<p className="mt-2 text-xs">Verify the cause before applying a fix. Nothing has been sent to the customer.</p>}
    </div>}
  </Panel>;
}
