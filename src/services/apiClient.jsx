import axios from 'axios';
import {getSession,getStoredSession,saveSession,clearSession,invalidateSession,purgeSession} from './session';
import {encryptLogin} from './loginEncryption';
import {claimRefreshGeneration,waitForRotation} from './refreshCoordination';
export const baseURL=(import.meta.env.VITE_API_BASE_URL||'/api/v1').replace(/\/$/,'');
const raw=axios.create({baseURL,timeout:20000,headers:{Accept:'application/json'}});
const apiClient=axios.create({baseURL,timeout:20000,headers:{Accept:'application/json'}});
const cancelled=()=>new axios.CanceledError('Session changed');
const lockName='omnicrm-auth-refresh';
const exclusive=fn=>navigator.locks?.request?navigator.locks.request(lockName,fn):fn();
const sessionHeaders=id=>({'X-Sophidesk-Session':id});
const rotateCookie=id=>raw.post('/auth/refresh',null,{headers:sessionHeaders(id)});
const revoke=id=>raw.post('/auth/logout',null,{headers:sessionHeaders(id),timeout:7000});
let refreshing=null;
async function refreshSession(stale){
  if(refreshing?.id===stale.id)return refreshing.promise;
  const rotate=async()=>{
    const latest=getSession();if(latest?.id!==stale.id)throw cancelled();
    if(latest.revision!==stale.revision)return latest;
    try{
      const {data}=await rotateCookie(latest.id);
      if(getSession()?.id!==latest.id)throw cancelled();
      return saveSession(data,latest.id);
    }catch(e){
      if(getSession()?.id===latest.id&&getSession()?.revision===latest.revision)clearSession(latest.id);
      throw e;
    }
  };
  const run=async()=>{
    const current=getSession();if(!current||current.id!==stale.id)throw cancelled();
    if(current.revision!==stale.revision)return current;
    if(navigator.locks?.request)return exclusive(rotate);
    // Some browsers lack Web Locks. A persisted atomic claim ensures
    // only one tab can send a given rotating token, even if a tab is suspended.
    try{
      const owner=await claimRefreshGeneration(current);
      return owner?await rotate():await waitForRotation(current);
    }catch(e){
      const latest=getSession();
      if(latest?.id===stale.id&&latest.revision!==stale.revision)return latest;
      if(latest?.id===stale.id)clearSession(stale.id);
      throw e;
    }
  };
  const promise=run();refreshing={id:stale.id,promise};try{return await promise;}finally{if(refreshing?.promise===promise)refreshing=null;}
}
apiClient.interceptors.request.use(config=>{
  const current=getSession();if(!current)throw cancelled();
  if(config._sessionId&&config._sessionId!==current.id)throw cancelled();
  config._sessionId=current.id;config._revision=current.revision;config.headers['X-Sophidesk-Session']=current.id;return config;
});
apiClient.interceptors.response.use(response=>{if(response.config._sessionId!==getSession()?.id)throw cancelled();return response;},async error=>{
  const config=error.config,current=getSession();
  if(!config||!current||config._sessionId!==current.id)throw error;
  if(error.response?.status!==401||config.url==='/auth/change-password')throw error;
  if(config._retried){
    if(current.revision===config._revision){
      if(config.url==='/auth/me'){
        clearSession(current.id);
      }else{
        // A feature endpoint can reject access while the session itself is still valid.
        try{await raw.get('/auth/me',{headers:sessionHeaders(current.id)});}
        catch(sessionError){
          const latest=getSession();
          if(sessionError.response?.status===401&&latest?.id===current.id&&latest.revision===current.revision)
            clearSession(current.id);
        }
      }
    }
    throw error;
  }
  config._retried=true;
  await refreshSession({id:config._sessionId,revision:config._revision});
  if(getSession()?.id!==config._sessionId)throw cancelled();
  return apiClient(config);
});
export const authService={
  async login(credentials){
    return exclusive(async()=>{
      if(getSession())throw cancelled();
      if(new URL(baseURL,location.href).origin!==location.origin || !window.isSecureContext)
        throw new Error('Open SophiDesk over HTTPS with its same-origin API.');
      const {data:challenge}=await raw.get('/auth/login-key');
      const body=await encryptLogin(credentials,challenge);
      const {data}=await raw.post('/auth/login',body,{headers:{'X-Sophidesk-Login':'1'}});
      if(getSession())throw cancelled();
      return saveSession(data,data.sessionId);
    });
  },
  me:()=>apiClient.get('/auth/me').then(r=>r.data),
  async logout(){
    const current=getSession();if(!current)return true;
    invalidateSession(current.id); // immediate logout in every tab
    return exclusive(async()=>{
      const stored=getStoredSession();if(stored?.id!==current.id)return false;
      try{
        try{await revoke(current.id);return true;}
        catch(error){
          if(error.response?.status!==401)return false;
          if(!navigator.locks?.request&&!(await claimRefreshGeneration(stored)))return false;
          await rotateCookie(current.id);
          await revoke(current.id);
          return true;
        }
      }catch{return false;
      }finally{purgeSession(current.id);}
    });
  },
  async changePassword(body){const id=getSession()?.id;await apiClient.post('/auth/change-password',body);if(id)clearSession(id);}
};
export default apiClient;
