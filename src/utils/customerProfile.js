export function customerForm(ticket){
  const p=ticket.customerProfile;
  return {name:p?p.name||'':ticket.customerName||'',email:p?p.email||'':ticket.email||'',phone1:p?p.phone1||'':ticket.phone||'',phone2:p?.phone2||'',whatsapp1:p?p.whatsapp1||'':ticket.channel==='WHATSAPP'?ticket.phone||'':'',whatsapp2:p?.whatsapp2||'',profileId:p?.id??null,version:p?.version??0};
}
export function customerPayload(form){
  const result={profileId:form.profileId??null,version:form.version};
  for(const k of ['name','email','phone1','phone2','whatsapp1','whatsapp2'])result[k]=String(form[k]??'').trim()||null;
  if(!['email','phone1','phone2','whatsapp1','whatsapp2'].some(k=>result[k]))throw new Error('Keep at least one phone, WhatsApp number or email address.');
  return result;
}
export function customerSearchFields(ticket){
  const p=ticket.customerProfile||{};
  return [ticket.id,ticket.subject,ticket.customerName,ticket.phone,ticket.email,ticket.contactHandle,p.name,p.email,p.phone1,p.phone2,p.whatsapp1,p.whatsapp2];
}
