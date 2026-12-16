import {get,post} from './helpers';
const path=id=>`/inbox/tickets/${id}`;
export const inbox={emailThread:(id,params,signal)=>get(`/tickets/${id}/email-thread`,params,signal),contact:(params,signal)=>get('/inbox/contact',params,signal),list:(params,signal)=>get('/inbox',params,signal),targets:(id,signal)=>get(`${path(id)}/reply-targets`,{},signal),reply:(id,body)=>post(`${path(id)}/replies`,body),outbound:(id,params,signal)=>get(`${path(id)}/outbound`,params,signal),pending:(params,signal)=>get('/inbox/pending-emails',params,signal)};
