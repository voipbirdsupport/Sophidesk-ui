import axios from 'axios';
import {getSession,getStoredSession,saveSession,clearSession,invalidateSession,purgeSession} from './session';
import {newId} from '../utils/format';
import {claimRefreshGeneration,waitForRotation} from './refreshCoordination';
export const baseURL=(import.meta.env.VITE_API_BASE_URL||'/api/v1').replace(/\/$/,'');
const raw=axios.create({baseURL,timeout:20000,headers:{Accept:'application/json'}});
const apiClient=axios.create({baseURL,timeout:20000,headers:{Accept:'application/json'}});
const cancelled=()=>new axios.CanceledError('Session changed');
const lockName='omnicrm-auth-refresh';
const exclusive=fn=>navigator.locks?.request?navigator.locks.request(lockName,fn):fn();
const revoke=async token=>{if(token)try{await raw.post('/auth/logout',null,{headers:{Authorization:`Bearer ${token}`},timeout:7000});return true;}catch{return false;}return false;};
let refreshing=null;
async function refreshSession(stale){
  if(refreshing?.id===stale.id)return refreshing.promise;
  const rotate=async()=>{
    const latest=getSession();if(latest?.id!==stale.id)throw cancelled();
    if(latest.accessToken!==stale.accessToken)return latest;
    let fresh;
    try{
      const {data}=await raw.post('/auth/refresh',{refreshToken:latest.refreshToken});fresh=data;
      if(getSession()?.id!==latest.id)throw cancelled();
      const saved=saveSession(data,latest.id);
      if(getSession()?.id!==latest.id)throw cancelled();
      return saved;
    }catch(e){
      // A rotated token whose response arrives after logout must not restore the session.
      if(fresh?.accessToken&&getSession()?.id!==latest.id){await revoke(fresh.accessToken);purgeSession(latest.id);}
      else if(getSession()?.id===latest.id&&getSession()?.accessToken===latest.accessToken)clearSession(latest.id);
      throw e;
    }
  };
  const run=async()=>{
    const current=getSession();if(!current||current.id!==stale.id)throw cancelled();
    if(current.accessToken!==stale.accessToken)return current;
    if(navigator.locks?.request)return exclusive(rotate);
    // An HTTP origin cannot use Web Locks. A persisted atomic claim ensures
    // only one tab can send a given rotating token, even if a tab is suspended.
    try{
      const owner=await claimRefreshGeneration(current);
      return owner?await rotate():await waitForRotation(current);
    }catch(e){
      const latest=getSession();
      if(latest?.id===stale.id&&latest.accessToken!==stale.accessToken)return latest;
      if(latest?.id===stale.id)clearSession(stale.id);
      throw e;
    }
  };
  const promise=run();refreshing={id:stale.id,promise};try{return await promise;}finally{if(refreshing?.promise===promise)refreshing=null;}
}
apiClient.interceptors.request.use(config=>{
  const current=getSession();if(!current)throw cancelled();
  if(config._sessionId&&config._sessionId!==current.id)throw cancelled();
  config._sessionId=current.id;config._accessToken=current.accessToken;config.headers.Authorization=`Bearer ${current.accessToken}`;return config;
});
apiClient.interceptors.response.use(response=>{if(response.config._sessionId!==getSession()?.id)throw cancelled();return response;},async error=>{
  const config=error.config,current=getSession();
  if(!config||!current||config._sessionId!==current.id)throw error;
  if(error.response?.status!==401||config.url==='/auth/change-password')throw error;
  if(config._retried){if(current.accessToken===config._accessToken)clearSession(current.id);throw error;}
  config._retried=true;
  await refreshSession({id:config._sessionId,accessToken:config._accessToken});
  if(getSession()?.id!==config._sessionId)throw cancelled();
  return apiClient(config);
});
export const authService={
  async login(credentials){const prior=getSession();return exclusive(async()=>{if(getSession()?.id!==prior?.id)throw cancelled();const {data}=await raw.post('/auth/login',credentials);if(getSession()?.id!==prior?.id){await revoke(data.accessToken);throw cancelled();}const next=saveSession(data,newId());if(prior)void revoke(prior.accessToken);return next;});},
  me:()=>apiClient.get('/auth/me').then(r=>r.data),
  async logout(){
    const current=getSession();if(!current)return true;
    invalidateSession(current.id); // immediate logout in every tab
    return exclusive(async()=>{
      const stored=getStoredSession();if(stored?.id!==current.id)return false;
      try{
        // Usually the access token still works. If expired, revoke using a rotated token,
        // without storing that token or restoring the user interface.
        if(await revoke(stored.accessToken))return true;
        if(stored.expiresAt<=Date.now()+1000){try{if(!navigator.locks?.request&&!(await claimRefreshGeneration(stored)))return false;const {data}=await raw.post('/auth/refresh',{refreshToken:stored.refreshToken},{timeout:7000});return await revoke(data.accessToken);}catch{return false;}}
        return false;
      }finally{purgeSession(current.id);}
    });
  },
  async changePassword(body){const id=getSession()?.id;await apiClient.post('/auth/change-password',body);if(id)clearSession(id);}
};
export default apiClient;
