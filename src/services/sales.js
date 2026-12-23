import api from './apiClient';
import {get,post,put} from './helpers';

export const customers=signal=>get('/sales/customers',{},signal);
export const estimates=signal=>get('/sales/estimates',{},signal);
export const settings=signal=>get('/sales/settings',{},signal);
export const saveSettings=(version,data)=>put('/sales/settings?version='+version,data);
export const defaults=signal=>get('/sales/defaults',{},signal);
export const detail=(kind,id,signal)=>get('/sales/'+kind+'/'+id,{},signal);
export const save=(kind,row,data)=>row?.id
  ?put('/sales/'+kind+'/'+row.id+'?version='+row.version,data)
  :post('/sales/'+kind,data);
export const changeStatus=(row,status)=>put('/sales/estimates/'+row.id+'/status?version='+row.version+'&status='+status,{});
export const invoices=signal=>get('/sales/invoices',{},signal);
export const convertEstimate=row=>post('/sales/estimates/'+row.id+'/invoice?version='+row.version,{});
export const markInvoiceSent=row=>put('/sales/invoices/'+row.id+'/sent?version='+row.version,{});
export const recordPayment=(row,payment)=>post('/sales/invoices/'+row.id+'/payments?version='+row.version,payment);

export const mailboxes=signal=>get('/sales/mailboxes',{},signal);
export const sendPdf=(kind,id,message)=>api.post('/sales/'+kind+'/'+id+'/email',message,{timeout:90000}).then(r=>r.data);
