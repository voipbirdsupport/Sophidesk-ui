import {useWorkspaceFeatures} from '../features/WorkspaceFeatures';
import {useMutation} from '../hooks/useMutation';
import api from '../services/apiClient';
import {Button,ErrorState,PageHeader,Panel,QueryState} from '../reusable/UI';

export default function WorkspaceModules(){
  const query=useWorkspaceFeatures();
  const mutation=useMutation();
  return <div className="space-y-4">
    <PageHeader title="Workspace modules" description="Manage the modules enabled for this installation."/>
    {mutation.error&&<ErrorState error={mutation.error}/>}
    <QueryState query={query}>
      <div className="grid gap-3 lg:grid-cols-3">
        {[['SALES','Sales'],['EMPLOYEES','Employee Management'],['ATTENDANCE','Attendance']].map(([code,name])=>{
          const enabled=query.data?.[code]===true;
          return <Panel key={code} className="flex items-center justify-between gap-4 p-4">
            <div><h2 className="font-semibold">{name}</h2><p className="text-sm text-slate-500">{enabled?'Enabled':'Disabled'}</p></div>
            <Button variant={enabled?'secondary':'primary'} disabled={mutation.busy||query.loading}
              onClick={()=>mutation.run(()=>api.put(`/workspace-features/${code}`,null,{params:{enabled:!enabled}}),()=>query.updateData(data=>({...data,[code]:!enabled})),'Module updated')}>
              {enabled?'Disable':'Enable'}
            </Button>
          </Panel>;
        })}
      </div>
    </QueryState>
  </div>;
}
