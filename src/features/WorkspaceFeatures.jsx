import {createContext,useContext} from 'react';
import {useAuth} from '../auth/AuthProvider';
import {useQuery} from '../hooks/useQuery';
import {get} from '../services/helpers';
import {EmptyState,QueryState} from '../reusable/UI';

const Features=createContext(null);
export function WorkspaceFeaturesProvider({children}){
  const {user}=useAuth();
  const query=useQuery(async signal=>{
    try{return await get('/workspace-features',undefined,signal);}
    catch(error){if(error.response?.status===404)return {SALES:true};throw error;}
  },`workspace-features:${user.id}`,true,30000);
  return <Features.Provider value={query}>{children}</Features.Provider>;
}
export const useWorkspaceFeatures=()=>useContext(Features);
export function FeatureGate({code,children}){
  const query=useWorkspaceFeatures();
  return <QueryState query={query}>
    {query.data?.[code]===true?children:<EmptyState title="Module unavailable" detail="Ask your Super Admin to enable this module."/>}
  </QueryState>;
}
