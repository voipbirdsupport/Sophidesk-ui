import {useEffect,useState} from 'react';
import {Navigate,Outlet,useLocation} from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import {useAuth} from '../auth/AuthProvider';
import {useWorkspaceFeatures} from '../features/WorkspaceFeatures';
import {useQuery} from '../hooks/useQuery';
import {get} from '../services/helpers';
import {ErrorState,Spinner} from '../reusable/UI';
import CallFollowup from '../components/CallFollowup';
export default function Layout({darkMode,toggleDarkMode}){const [collapsed,setCollapsed]=useState(()=>{try{return localStorage.getItem('omnicrm.ui.sidebar')==='compact';}catch{return false;}});const [mobileOpen,setMobileOpen]=useState(false);const location=useLocation();
const {admin,can,sessionId}=useAuth();
const enabled=useWorkspaceFeatures().data?.ATTENDANCE===true;
const self=enabled&&can('ATTENDANCE:READ');
const attendance=useQuery(signal=>get('/attendance/me',undefined,signal),`attendance-layout:${sessionId}`,self,15000);
const mustClock=self&&!admin&&can('ATTENDANCE:CREATE');
const checkingAttendance=mustClock&&!attendance.data;
const attendanceOnly=mustClock&&!!attendance.data&&attendance.data.linked&&
  attendance.data.eligible&&!attendance.data.clockedInToday&&!attendance.data.current;
const atAttendance=location.pathname==='/attendance';
const completedRequiredClockIn=atAttendance&&location.state?.requiredClockIn&&
  !!attendance.data&&(attendance.data.clockedInToday||attendance.data.current);
let content=<Outlet context={{attendance}}/>;
if(completedRequiredClockIn){
  content=<Navigate to="/" replace/>;
}else if(attendanceOnly&&!atAttendance){
  content=<Navigate to="/attendance" replace state={{requiredClockIn:true}}/>;
}else if(checkingAttendance&&!atAttendance){
  content=attendance.error?<ErrorState error={attendance.error} onRetry={attendance.reload}/>:
    <div className="grid min-h-40 place-items-center"><Spinner label="Checking attendance"/></div>;
}
useEffect(()=>setMobileOpen(false),[location.pathname]);useEffect(()=>{if(!mobileOpen)return;const key=e=>{if(e.key==='Escape')setMobileOpen(false);};document.addEventListener('keydown',key);return()=>document.removeEventListener('keydown',key);},[mobileOpen]);const toggle=()=>setCollapsed(v=>{try{localStorage.setItem('omnicrm.ui.sidebar',v?'expanded':'compact');}catch{}return !v;});return <div style={{'--sidebar-width':collapsed?'60px':'208px','--header-height':'64px',backgroundColor:darkMode?'#0b1120':'#f4f6f5'}} className="min-h-screen font-sans text-slate-800"><a href="#main-content" className="fixed left-2 top-2 z-[100] -translate-y-24 rounded bg-white p-3 focus:translate-y-0">Skip to content</a><Sidebar attendanceOnly={attendanceOnly||checkingAttendance} collapsed={collapsed} mobileOpen={mobileOpen} close={()=>setMobileOpen(false)}/><Header collapsed={collapsed} toggle={toggle} openMenu={()=>setMobileOpen(true)} darkMode={darkMode} toggleDarkMode={toggleDarkMode}/><main id="main-content" tabIndex={-1} className="min-h-screen pt-[var(--header-height)] transition-[padding] duration-200 lg:pl-[var(--sidebar-width)]"><div className="mx-auto w-full max-w-[1800px] min-w-0 space-y-3 p-2.5 sm:p-4 lg:p-4">{content}<footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4 text-[11px] text-slate-400"><span>Sophidesk</span><span>Powered by <strong className="tracking-wider text-brand-700">VOIPBIRD</strong></span></footer></div></main>{!attendanceOnly&&!checkingAttendance&&<CallFollowup/>}</div>;}
