import {useAuth} from '../auth/AuthProvider';
import {users} from '../services/identityService';
import {tickets} from '../services/ticketService';
import {allPages} from '../services/helpers';
import {useQuery} from './useQuery';
import {shortId} from '../utils/format';
export function useDepartments(){
  const {user,admin,can,sessionId}=useAuth();
  const enabled=admin||['TICKETS:READ','TICKETS:CREATE','TICKETS:UPDATE'].some(p=>can(p));
  const scope=(user?.departmentIds||[]).slice().sort().join(',');
  const q=useQuery(()=>allPages(tickets.departmentOptions),`directory-departments:${sessionId}:${user?.id}:${scope}`,enabled);
  const allowed=new Set(user?.departmentIds||[]);
  const rows=(q.data||[]).filter(d=>admin||allowed.has(d.id));
  const options=rows.filter(d=>d.active).map(d=>({value:d.id,label:d.name}));
  return {...q,rows,options,name:id=>rows.find(x=>x.id===id)?.name||(id?'Unknown department':'—')};
}
export function useUsers(enabled=true){const {can}=useAuth();const q=useQuery(()=>allPages(users.list),'directory-users',enabled&&can('USERS:READ'));return {...q,options:(q.data||[]).filter(x=>x.active).map(x=>({value:x.id,label:x.displayName})),name:id=>q.data?.find(x=>x.id===id)?.displayName||(id?shortId(id):'Unassigned')};}
export function useAssignmentOptions(departmentId,enabled=true,allUsers=false){const {admin,user,can}=useAuth();const allowed=admin||(allUsers&&user?.authorities?.includes('ROLE_ADMIN')&&can('TICKETS:UPDATE'));const q=useQuery(()=>allPages(tickets.assignmentOptions,{departmentId,allUsers}),`assignees:${departmentId}:${allUsers}`,!!departmentId&&enabled&&allowed);return {...q,options:(q.data||[]).map(u=>({value:u.id,label:`${u.displayName}${u.extension?' · '+u.extension:''}`}))};}
