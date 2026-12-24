import {useEffect,useRef,useState} from 'react';
import {Copy,Monitor,Send,ShieldCheck} from 'lucide-react';
import {Link,useSearchParams} from 'react-router-dom';
import {useAuth} from '../auth/AuthProvider';
import {useQuery} from '../hooks/useQuery';
import {useMutation} from '../hooks/useMutation';
import {Button,ErrorState,Field,PageHeader,Panel,QueryState,Select} from '../reusable/UI';
import {tickets} from '../services/ticketService';
import {inbox} from '../services/inboxService';
import {post} from '../services/helpers';
import {activeTicket,newId,shortId} from '../utils/format';

function Session({ticket}){
  const {user,can}=useAuth();
  const [room,setRoom]=useState(null);
  const [ready,setReady]=useState(false);
  const [target,choose]=useState('');
  const [sent,setSent]=useState(false);
  const [copied,copy]=useState('');
  const frame=useRef(null);
  const start=useMutation(),send=useMutation();
  const enabled=can('INBOX:READ','INBOX:CREATE','TICKETS:READ')&&activeTicket(ticket);
  const destinations=useQuery(s=>inbox.targets(ticket.id,s),'assist:'+ticket.id+':targets',enabled&&ready);
  const choices=(destinations.data||[]).filter(x=>x.replyWindowOpen&&!x.recipient?.startsWith('group:'));
  const recipient=choices.find(x=>x.inboundEventId===target);
  const number=user.id.replaceAll('-','').slice(0,12).toUpperCase();
  useEffect(()=>{
    function receive(e){
      if(!room||e.origin!==new URL(room.viewer).origin||e.source!==frame.current?.contentWindow)return;
      if(e.data==='assist-ready')setReady(true);
      if(e.data==='assist-ended')setReady(false);
    }
    window.addEventListener('message',receive);
    return ()=>window.removeEventListener('message',receive);
  },[room]);
  const message=room?`${user.displayName} · SophiDesk Assist ${number}\nOpen this private link on your computer within 10 minutes. Choose view-only sharing or, if available, approve Windows control. You can stop at any time.\n${room.invite}`:'';
  function create(){
    setReady(false);choose('');setSent(false);copy('');send.clear();
    start.run(()=>post('/tickets/'+ticket.id+'/assist',{}),r=>setRoom({...r,requestId:newId()}),null);
  }
  return <div className="space-y-4">
    <Panel className="flex flex-wrap items-center justify-between gap-3 p-4">
      <div className="min-w-0"><p className="text-xs font-semibold text-brand-700">Ticket {shortId(ticket.id)} · {user.displayName} · {number}</p>
        <h2 className="mt-1 break-words font-semibold text-ink">{ticket.subject}</h2></div>
      {!room&&enabled&&<Button icon={Monitor} busy={start.busy} onClick={create}>Create invitation</Button>}
      {!enabled&&<p className="text-sm">Requires an active ticket and inbox reply access.</p>}
      {start.error&&<ErrorState error={start.error}/>}
    </Panel>
    {room&&<Panel className="overflow-hidden">
      <iframe title="Assist live screen" ref={frame} onLoad={()=>frame.current?.contentWindow?.postMessage('assist-check',new URL(room.viewer).origin)} className="h-[65vh] min-h-[420px] w-full border-0" src={room.viewer} allowFullScreen referrerPolicy="no-referrer"/>
      {ready&&<div className="space-y-3 border-t p-4">
        <p className="text-sm font-semibold">Private invitation · One use · Expires in 10 minutes</p>
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-0 flex-1"><Field label="Send to"><Select placeholder="Select private conversation" disabled={sent||send.busy} value={target}
            options={choices.map(x=>({value:x.inboundEventId,label:x.channel+' · '+x.recipient+(x.subject?' · '+x.subject:'')}))}
            onChange={e=>choose(e.target.value)}/></Field></div>
          <Button icon={Send} busy={send.busy} disabled={!recipient||sent} onClick={()=>send.run(()=>inbox.reply(ticket.id,{requestId:room.requestId,inboundEventId:target,body:message}),()=>setSent(true),'Invitation queued')}>{sent?'Queued':'Send invitation'}</Button>
          <Button variant="secondary" icon={Copy} onClick={async()=>{try{await navigator.clipboard.writeText(room.invite);copy('Link copied')}catch{copy('Clipboard blocked. Select the link below.')}}}>Copy link</Button>
        </div>
        <p className="whitespace-pre-wrap break-all rounded-lg bg-slate-50 p-3 text-xs text-slate-600">{message}</p>
        {copied&&<p role="status" className="text-sm">{copied}</p>}
        {(send.error||destinations.error)&&<ErrorState error={send.error||destinations.error}/>}
      </div>}
      <div className="p-3"><Button variant="secondary" onClick={()=>{setRoom(null);setReady(false)}}>Close viewer</Button></div>
    </Panel>}
    <Panel className="space-y-2 p-5 text-sm text-slate-600">
      <h2 className="flex items-center gap-2 font-semibold text-ink"><ShieldCheck size={18}/>Customer-approved screen sharing</h2>
      <p>Keep this page open. Browser sharing is view-only. Windows control requires the approved portable client. Select Disconnect in Assist to end the session.</p>
      <details><summary className="cursor-pointer font-semibold text-brand-800">Need mouse and keyboard control on Windows?</summary>
        <p className="mt-2">If enabled, the customer downloads SophiDesk Assist, verifies the invitation and approves help. Confirm their RustDesk ID privately, enter it in the embedded console, and wait for their approval. End the session using Disconnect in Assist.</p>
      </details>
    </Panel>
  </div>;
}
export default function Assist(){
  const [params]=useSearchParams();
  const id=params.get('ticket');
  const linked=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id||'');
  const ticket=useQuery(()=>tickets.get(id),'assist:'+id,linked);
  return <div className="space-y-4">
    <PageHeader title="Assist" back={linked?'/tickets/'+id:'/tickets'} description="One-to-one screen sharing"/>
    {linked?<QueryState query={ticket}>{ticket.data&&<Session key={id} ticket={ticket.data}/>}</QueryState>:
      <Panel className="space-y-4 p-6"><h2 className="font-semibold">Choose an active ticket to start</h2>
        <p className="text-sm">Open a ticket and select Assist to invite the customer.</p>
        <Link className="inline-block rounded-lg bg-brand-900 px-4 py-2 text-sm font-semibold text-white" to="/tickets">Browse tickets</Link></Panel>}
  </div>;
}
