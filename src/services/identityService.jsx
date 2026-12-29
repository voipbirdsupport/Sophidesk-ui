import {crud,get,put,post,del} from './helpers';
export const users={...crud('/users'),updateAdminRoles:(id,body)=>put(`/users/${id}/roles`,body),resetPassword:(id,password)=>post(`/users/${id}/reset-password`,{password})};
export const roles=crud('/roles');export const modules=crud('/modules');
export const departments={...crud('/departments'),members:(id,params)=>get(`/departments/${id}/users`,params),add:(id,userId)=>put(`/departments/${id}/users/${userId}`),removeMember:(id,userId)=>del(`/departments/${id}/users/${userId}`)};
export const audit={list:(params,signal)=>get('/audit',params,signal)};
