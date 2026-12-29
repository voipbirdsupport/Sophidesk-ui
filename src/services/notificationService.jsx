import {get,post} from './helpers';
const path='/notifications/assignments';
export const assignmentNotifications={list:signal=>get(path,undefined,signal),read:id=>post(`${path}/${id}/read`),readAll:()=>post(`${path}/read-all`)};

const todoPath='/todos/notifications';
export const todoNotifications={
  list:async signal=>{
    try{return await get(todoPath,undefined,signal);}
    catch(error){if(error.response?.status===404)return {items:[],unreadCount:0};throw error;}
  },
  read:id=>post(`${todoPath}/${id}/read`),
  readAll:()=>post(`${todoPath}/read-all`),
};

export async function pendingLeaveAlerts(signal){
  try{return await get('/employee-payroll/leave/alerts',undefined,signal);}
  catch(error){if(error.response?.status===404)return {items:[],pendingCount:0};throw error;}
}
