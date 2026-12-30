import {createContext,useContext,useEffect,useState,useCallback,useRef} from 'react';
import {authService} from '../services/apiClient';
import {getSession,subscribeSession,resolveSessionUser} from '../services/session';
import {can,isAdmin} from '../utils/permissions';
import useIdleLogout from './useIdleLogout';
const AuthContext=createContext(null);
export function AuthProvider({children}){
  const [session,setSession]=useState(()=>getSession());const [profile,setProfile]=useState(null);const [loading,setLoading]=useState(!!session);const [error,setError]=useState('');const seq=useRef(0);
  useEffect(()=>subscribeSession(next=>{setSession(next);if(!next){++seq.current;setProfile(null);setLoading(false);setError('');}}),[]);
  const reload=useCallback(async()=>{const s=getSession();if(!s)return;const ticket=++seq.current;try{const user=await authService.me();if(seq.current===ticket&&getSession()?.id===s.id){setProfile({id:s.id,user});setError('');}}catch(e){if(seq.current===ticket&&getSession()?.id===s.id){setProfile(null);setError('Unable to verify your session. Check the backend connection and try again.');}}finally{if(seq.current===ticket)setLoading(false);}},[]);
  useEffect(()=>{if(!session?.id)return;setLoading(true);setProfile(null);setError('');void reload();},[session?.id,reload]);
  useEffect(()=>{if(!session?.id)return;const focus=()=>{if(document.visibilityState==='visible')void reload();};const timer=setInterval(focus,60000);window.addEventListener('focus',focus);return()=>{clearInterval(timer);window.removeEventListener('focus',focus);};},[session?.id,reload]);
  useIdleLogout(session?.id,authService.logout);
  const user=resolveSessionUser(profile,session);
  const value={user,sessionId:session?.id,loading:!!session&&!user&&(loading||!error),error,reload,login:authService.login,logout:authService.logout,can:(...p)=>can(user,...p),admin:isAdmin(user)};
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export const useAuth=()=>useContext(AuthContext);
