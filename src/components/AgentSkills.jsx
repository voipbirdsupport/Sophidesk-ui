import {get,put} from '../services/helpers';
import {useQuery} from '../hooks/useQuery';
import RecordEditor from '../reusable/RecordEditor';
import {Field,Textarea,QueryState} from '../reusable/UI';

export default function AgentSkills({row,close}){
  const path='/users/'+row.id+'/skills';
  const q=useQuery(signal=>get(path,{},signal),path);
  return <QueryState query={q}>{q.data&&<RecordEditor title={'Skills · '+row.displayName}
    description="Separate skills with commas. Matching agents in the department are prioritized, then the lightest active workload. Clear all skills to opt out of automatic routing."
    initial={{text:q.data.skills.join(', ')}} onClose={close}
    onSave={f=>put(path,{skills:f.text.split(',').map(s=>s.trim()).filter(Boolean)})}
    render={(f,set)=><Field label="Support skills"><Textarea rows={4} placeholder="WiFi, networking, engineer, 3CX" value={f.text} onChange={e=>set('text',e.target.value)}/></Field>}/>}</QueryState>;
}
