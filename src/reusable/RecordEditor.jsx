import {useState} from 'react';
import Modal from './Modal';
import {Button,ErrorState} from './UI';
import {useMutation} from '../hooks/useMutation';
export default function RecordEditor({title,description,initial,render,onSave,onDone,onClose,page=false,wide=false,saveLabel='Save changes',message='Changes saved',disabled=false}){const [form,setForm]=useState(initial);const mutation=useMutation();const set=(key,value)=>setForm(s=>({...s,[key]:value}));const content=<form className="space-y-4" onSubmit={e=>{e.preventDefault();void mutation.run(()=>onSave(form),result=>{if(page)onDone?.(result,form);else onDone?.(result);onClose();},message);}}>{mutation.error&&<ErrorState error={mutation.error}/>}<fieldset disabled={mutation.busy} className="space-y-4">{render(form,set,setForm)}</fieldset><div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4"><Button variant="secondary" onClick={onClose} disabled={mutation.busy}>Cancel</Button><Button type="submit" busy={mutation.busy} disabled={disabled}>{saveLabel}</Button></div></form>;
  if(page)return <section className="space-y-4"><h1 className="text-2xl font-bold">{title}</h1><div className="rounded-xl border bg-white p-5 shadow-panel">{content}</div></section>;
  return <Modal title={title} description={description} wide={wide} onClose={onClose} busy={mutation.busy}>{content}</Modal>;}
