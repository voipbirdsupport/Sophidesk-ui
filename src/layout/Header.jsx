import {Handoffs} from '../pages/Prompts';
import {useEffect,useRef,useState} from 'react';
import {ChevronDown,LogOut,Menu,Moon,PanelLeftClose,PanelLeftOpen,Settings,Sun,UserRound} from 'lucide-react';
import {Link,useLocation} from 'react-router-dom';
import {useAuth} from '../auth/AuthProvider';
import {navGroups} from '../utils/navigation';
import NotificationBell from '../components/NotificationBell';
import {initials} from '../utils/format';
import {useToast} from '../reusable/Toast';

export default function Header({collapsed,openMenu,toggle,darkMode,toggleDarkMode}) {
  const {user,can,admin,logout}=useAuth();
  const location=useLocation();
  const [open,setOpen]=useState(false);
  const menu=useRef(null);
  const toast=useToast();
  const title=navGroups.flatMap(g=>g.items).filter(n=>n.path==='/'?location.pathname==='/':location.pathname.startsWith(n.path)).at(-1)?.title||(location.pathname==='/profile'?'My profile':'Workspace');

  useEffect(()=>setOpen(false),[location.pathname]);
  useEffect(()=>{
    if(!open)return;
    const fn=e=>{if(!menu.current?.contains(e.target))setOpen(false);};
    const key=e=>{if(e.key==='Escape')setOpen(false);};
    document.addEventListener('pointerdown',fn);
    document.addEventListener('keydown',key);
    return()=>{
      document.removeEventListener('pointerdown',fn);
      document.removeEventListener('keydown',key);
    };
  },[open]);

  return <header className="fixed top-0 right-0 left-0 z-30 flex h-[var(--header-height)] items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 shadow-sm transition-[left] duration-200 sm:px-4 lg:left-[var(--sidebar-width)]">
    <div className="flex min-w-0 items-center gap-3">
      <button type="button" className="rounded-md p-2 text-slate-600 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-600 lg:hidden" onClick={openMenu} aria-label="Open navigation"><Menu size={20}/></button>
      <button type="button" className="hidden shrink-0 rounded-md p-2 text-slate-600 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-600 lg:inline-flex" onClick={toggle} aria-label={collapsed?'Expand sidebar':'Collapse sidebar'} title={collapsed?'Expand sidebar':'Collapse sidebar'} aria-expanded={!collapsed}>{collapsed?<PanelLeftOpen size={19}/>:<PanelLeftClose size={19}/>}</button>
      <div className="min-w-0">
        <p className="hidden text-[10px] font-semibold uppercase tracking-wider text-slate-400 sm:block">Sophidesk / Workspace</p>
        <p className="truncate text-sm font-semibold text-ink sm:text-base">{title}</p>
      </div>
    </div>
    <div className="flex shrink-0 items-center gap-2 sm:gap-4">
      <span className="hidden rounded-md bg-brand-50 px-2.5 py-1.5 text-[11px] font-semibold text-brand-700 xl:inline">UAE · GST</span>
      <button type="button" onClick={toggleDarkMode} aria-label={darkMode?'Use light mode':'Use dark mode'} aria-pressed={darkMode} title={darkMode?'Use light mode':'Use dark mode'} className="rounded-md p-2 text-slate-600 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-600">
        {darkMode?<Sun size={18}/>:<Moon size={18}/>}
      </button>
      {admin&&<Handoffs/>}<NotificationBell/>
      <div className="relative" ref={menu}>
        <button onClick={()=>setOpen(v=>!v)} aria-expanded={open} aria-label="Account menu" className="flex items-center gap-2 rounded-lg p-1 text-left hover:bg-slate-50">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-800">{initials(user.displayName)}</div>
          <div className="hidden max-w-[160px] sm:block">
            <p className="truncate text-xs font-semibold text-slate-800">{user.displayName}</p>
            <p className="text-[10px] text-slate-500">{admin?'Super Admin':user.username}</p>
          </div>
          <ChevronDown size={14} className="text-slate-400"/>
        </button>
        {open&&<div className="absolute right-0 top-full mt-2 w-56 rounded-xl border border-slate-200 bg-white p-1.5 shadow-float">
          <div className="border-b border-slate-100 px-3 py-2">
            <p className="truncate text-xs font-semibold">{user.displayName}</p>
            <p className="truncate text-xs text-slate-500">{user.username}</p>
          </div>
          <Link to="/profile" className="flex items-center gap-2 rounded-md px-3 py-2.5 text-sm hover:bg-slate-50"><UserRound size={16}/> My profile</Link>
          {admin&&<Link to="/integrations" className="flex items-center gap-2 rounded-md px-3 py-2.5 text-sm hover:bg-slate-50"><Settings size={16}/> Integrations</Link>}
          <button onClick={async()=>{setOpen(false);const revoked=await logout();if(!revoked)toast('Signed out of all local tabs. Server revocation could not be confirmed.','error');}} className="flex w-full items-center gap-2 rounded-md px-3 py-2.5 text-left text-sm text-red-600 hover:bg-red-50"><LogOut size={16}/> Sign out</button>
        </div>}
      </div>
    </div>
  </header>;
}
