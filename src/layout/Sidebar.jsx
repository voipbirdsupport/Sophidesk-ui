import {NavLink} from 'react-router-dom';
import {X} from 'lucide-react';
import {useAuth} from '../auth/AuthProvider';
import {routeAllowed} from '../utils/permissions';
import {navGroups} from '../utils/navigation';
import logo from '../assets/ali-sons.png';

export default function Sidebar({collapsed,mobileOpen,close}) {
  const {user}=useAuth();
  return <>
    <button aria-label="Close navigation" tabIndex={mobileOpen?0:-1} onClick={close} className={`fixed inset-0 z-40 bg-slate-950/45 transition-opacity lg:hidden ${mobileOpen?'opacity-100':'pointer-events-none opacity-0'}`}/>
    <aside className={`fixed inset-y-0 left-0 z-50 flex w-[208px] flex-col bg-brand-900 text-white transition-[width,transform] duration-200 ${mobileOpen?'translate-x-0 visible':'-translate-x-full invisible lg:visible'} lg:w-[var(--sidebar-width)] lg:translate-x-0`} aria-label="Main navigation">
      <div className={`flex h-[var(--header-height)] shrink-0 items-center gap-2.5 border-b border-white/10 px-3 ${collapsed?'lg:justify-center lg:px-1.5':''}`}>
        <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-md bg-white p-0.5"><img src={logo} alt="Ali & Sons" className="h-full w-full object-contain"/></div>
        <div className={`min-w-0 ${collapsed?'lg:hidden':''}`}><div className="truncate text-[15px] font-bold tracking-tight">Sophidesk</div><div className="text-[10px] font-medium tracking-wide text-emerald-100/65">Ali &amp; Sons</div></div>
        <button type="button" onClick={close} className="ml-auto rounded-md p-1 text-emerald-100/80 lg:hidden" aria-label="Close menu"><X size={19}/></button>
      </div>
      <nav className="flex-1 overflow-y-auto overflow-x-hidden px-2 py-4">
        {navGroups.map(g=>{const items=g.items.filter(item=>routeAllowed(user,item));return items.length>0&&<div key={g.name} className="mb-5">
          <p className={`mb-1.5 px-2 text-[9px] font-bold uppercase tracking-[.12em] text-emerald-100/50 ${collapsed?'lg:hidden':''}`}>{g.name}</p>
          <div className="space-y-0.5">{items.map(({path,title,icon:Icon})=><NavLink key={path} to={path} end={path==='/'} onClick={close} title={title} aria-label={title} className={({isActive})=>`flex min-h-[36px] items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[12px] font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-white ${isActive?'bg-white/15 text-white':'text-emerald-50/75 hover:bg-white/10 hover:text-white'} ${collapsed?'lg:justify-center lg:px-1.5':''}`}><Icon size={17} strokeWidth={1.8} className="shrink-0"/><span className={`whitespace-nowrap ${collapsed?'lg:hidden':''}`}>{title}</span></NavLink>)}</div>
        </div>;})}
      </nav>
      <div className="shrink-0 border-t border-white/10 p-3"><div className={`text-[10px] tracking-wide text-emerald-50/55 ${collapsed?'lg:text-center':''}`}><span className={collapsed?'lg:hidden':''}>Powered by </span><span className="font-bold tracking-wider text-emerald-50" title="Powered by VOIPBIRD">{collapsed?<><span className="lg:hidden">VOIPBIRD</span><span className="hidden lg:inline">VB</span></>:'VOIPBIRD'}</span></div></div>
    </aside>
  </>;
}
