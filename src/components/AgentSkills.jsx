import {get,put} from '../services/helpers';
import {useQuery} from '../hooks/useQuery';
import RecordEditor from '../reusable/RecordEditor';
import {Field,Textarea,QueryState} from '../reusable/UI';

const skillsPath=id=>`/users/${id}/skills`;

function useAgentSkills(id){
  const path=skillsPath(id);
  return useQuery(signal=>get(path,undefined,signal),path);
}

export function AgentSkillSummary({id}){
  const query=useAgentSkills(id);
  const skills=query.data?.skills||[];
  return <section aria-label="Support skills" className="mt-4 border-t border-slate-100 pt-4">
    <h3 className="mb-2 text-sm font-semibold">Support skills</h3>
    <QueryState query={query}>
      {skills.length?<ul className="flex flex-wrap gap-2">
        {skills.map(skill=><li key={skill} className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700 break-all">{skill}</li>)}
      </ul>:<p className="text-sm text-slate-500">No support skills assigned.</p>}
    </QueryState>
  </section>;
}

export default function AgentSkills({row,close}){
  const path=skillsPath(row.id);
  const q=useAgentSkills(row.id);
  return <QueryState query={q}>{q.data&&<RecordEditor title={'Skills · '+row.displayName}
    description="Separate skills with commas. Matching agents in the department are prioritized, then the lightest active workload. Clear all skills to opt out of automatic routing."
    initial={{text:q.data.skills.join(', ')}} onClose={close}
    onSave={f=>put(path,{skills:f.text.split(',').map(s=>s.trim()).filter(Boolean)})}
    render={(f,set)=><Field label="Support skills"><Textarea rows={4} placeholder="WiFi, networking, engineer, 3CX" value={f.text} onChange={e=>set('text',e.target.value)}/></Field>}/>}</QueryState>;
}
