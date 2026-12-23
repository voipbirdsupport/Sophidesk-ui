import {useState} from 'react';
import {Mail,Paperclip,Send} from 'lucide-react';
import {useAuth} from '../../auth/AuthProvider';
import {useQuery} from '../../hooks/useQuery';
import {useMutation} from '../../hooks/useMutation';
import {Button,Field,Input,Select,Textarea,QueryState,ErrorState} from '../../reusable/UI';
import Modal from '../../reusable/Modal';
import {mailboxes,sendPdf} from '../../services/sales';
import {money} from './pricing';

export default function SalesEmail({row,number,invoice=false,reload}){
  const {can}=useAuth();
  const [open,setOpen]=useState(false);
  if(!['INBOX:READ','INBOX:CREATE','TICKETS:READ'].every(p=>can(p)))return null;
  return <>
    <Button icon={Mail} variant="secondary" onClick={()=>setOpen(true)}>Email PDF</Button>
    {open&&<Compose row={row} number={number} invoice={invoice} close={()=>setOpen(false)} reload={reload}/>}
  </>;
}

function Compose({row,number,invoice,close,reload}){
  const q=useQuery(mailboxes,'sales-mailboxes');
  const send=useMutation();
  const kind=invoice?'invoice':'estimate';
  const [id,choose]=useState('');
  const [to,setTo]=useState(row.billing.email||'');
  const [subject,setSubject]=useState([number,row.document.subject].filter(Boolean).join(' · ').replace(/[\r\n]/g,' ').slice(0,250));
  const [body,setBody]=useState('Hello '+row.billing.name+',\n\nPlease find '+kind+' '+number+' for '+money(row.document.currency,row.amount)+' attached.\n\nThank you,\n'+(row.company.name||''));
  const options=q.data||[];
  const sender=options.find(m=>m.id===id)||(!id&&options.length===1?options[0]:null);
  const uncertain=send.error&&(!send.error.response||send.error.response.status>=500||send.error.response.status===409);
  function submit(event){
    event.preventDefault();
    if(!sender||uncertain)return;
    send.run(()=>sendPdf(kind+'s',row.id,{mailbox:sender.id,from:sender.address,version:row.version,
      to:to.trim(),subject:subject.trim(),body:body.trim()}),()=>{close();reload()},
      'Email accepted by the mail provider. Delivery is not confirmed.');
  }
  return <Modal title={'Email '+number} busy={send.busy} onClose={()=>{close();if(uncertain)reload()}}>
    <QueryState query={q}>{options.length===0?
      <p>No active mailbox is available to your department. Ask an administrator to connect an email account.</p>:
      <form onSubmit={submit} className="space-y-4">
        <Field label="From"><Select required placeholder="Choose a mailbox" value={sender?.id||''}
          options={options.map(m=>({value:m.id,label:m.name+' · '+m.address}))} onChange={e=>choose(e.target.value)}/></Field>
        <Field label="To"><Input required type="email" maxLength={254} value={to} onChange={e=>setTo(e.target.value)}/></Field>
        <Field label="Subject"><Input required maxLength={250} value={subject} onChange={e=>setSubject(e.target.value)}/></Field>
        <Field label="Message"><Textarea required rows={6} maxLength={16000} value={body} onChange={e=>setBody(e.target.value)}/></Field>
        <div className="rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
          <strong className="flex items-center gap-2"><Paperclip size={16}/>{number}.pdf</strong>
          <p className="mt-1">Includes saved billing and payment details. Check the recipient before sending.</p>
          {(invoice?!row.sent:row.status==='DRAFT')&&<p>Provider acceptance marks this draft as sent and locks editing.</p>}
        </div>
        {send.error&&<ErrorState error={send.error}/>}
        {uncertain&&<p role="alert">Check the document and sender mailbox before trying again.</p>}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" disabled={send.busy} onClick={()=>{close();if(uncertain)reload()}}>Close</Button>
          <Button type="submit" icon={Send} busy={send.busy} disabled={!sender||!!uncertain||!body.trim()||!subject.trim()}>Send email</Button>
        </div>
      </form>}</QueryState>
  </Modal>;
}
