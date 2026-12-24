import api from './apiClient';
import {crud,get,post,put,patch,del} from './helpers';
const path=id=>`/tickets/${id}`;
export const tickets={...crud('/tickets'),close:(id,body)=>post(`${path(id)}/close`,body),remove:(id,version)=>api.delete(path(id),{params:{version}}).then(r=>r.data),events:(id,params,signal)=>get(`${path(id)}/events`,params,signal),priority:(id,body)=>patch(`${path(id)}/priority`,body),assign:(id,body)=>patch(`${path(id)}/assignment`,body),departmentOptions:(params,signal)=>get('/tickets/department-options',params,signal),assignmentOptions:(params,signal)=>get('/tickets/assignment-options',params,signal),linkPhone:(id,body)=>patch(`${path(id)}/phone`,body),retry:id=>post(`${path(id)}/classification/retry`)};
export const customers={update:(id,body)=>put(`${path(id)}/customer-profile`,body),history:(id,params,signal)=>get(`${path(id)}/customer-profile/tickets`,params,signal)};
export const tasks={list:(id,params,signal)=>get(`${path(id)}/tasks`,params,signal),create:(id,body)=>post(`${path(id)}/tasks`,body),update:(id,taskId,body)=>put(`${path(id)}/tasks/${taskId}`,body),cancel:(id,taskId)=>del(`${path(id)}/tasks/${taskId}`)};
export const reminders={list:(params,signal)=>get('/task-reminders',params,signal),ack:(t,id,version)=>patch(`${path(t)}/tasks/${id}/reminder/acknowledge`,{version})};
export const sales={list:(params,signal)=>get('/sales-pipeline',params,signal),get:id=>get(`/sales-pipeline/${id}`),update:(id,body)=>put(`/sales-pipeline/${id}`,body)};
