import {useAssignmentOptions} from '../hooks/useDirectory';
import {useMutation} from '../hooks/useMutation';
import {tickets} from '../services/ticketService';
import {Select,inputClass,ErrorState} from '../reusable/UI';
import {activeTicket} from '../utils/format';
export default function InlineAssignment({ticket,onAssigned}){
 const options=useAssignmentOptions(ticket.departmentId,activeTicket(ticket),true);
 const mutation=useMutation();const current=ticket.assignedUserId||'';
 if(!activeTicket(ticket))return <span className="text-xs text-slate-400">—</span>;
 const choices=current&&!options.options.some(x=>x.value===current)?[{value:current,label:ticket.assignedUserName||'Current owner'},...options.options]:options.options;
 return <div className="min-w-0 space-y-1"><Select className={`${inputClass} appearance-none !h-8 !py-1 !pl-2 !pr-7 !text-xs`} aria-label={'Assign ticket '+ticket.id} placeholder="SYSTEM" value={current} options={choices} disabled={options.loading||!!options.error||mutation.busy} onChange={e=>{const id=e.target.value;if(id===current)return;mutation.run(()=>tickets.assign(ticket.id,{departmentId:ticket.departmentId,assignedUserId:id||null,version:ticket.version}),onAssigned,'Ticket assignment updated');}}/>{(mutation.error||options.error)&&<ErrorState error={mutation.error||options.error} onRetry={onAssigned}/>}</div>;
}
