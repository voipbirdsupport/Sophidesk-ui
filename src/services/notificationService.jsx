import {get,post} from './helpers';
const path='/notifications/assignments';
export const assignmentNotifications={list:signal=>get(path,undefined,signal),read:id=>post(`${path}/${id}/read`),readAll:()=>post(`${path}/read-all`)};
