import {useEffect,useState} from 'react';
import {NavLink,useLocation} from 'react-router-dom';
import {X,ChevronDown,BriefcaseBusiness,Settings} from 'lucide-react';
import {useAuth} from '../auth/AuthProvider';
import {routeAllowed} from '../utils/permissions';
import {navGroups} from '../utils/navigation';
import {useWorkspaceFeatures} from '../features/WorkspaceFeatures';

export default function Sidebar({collapsed,mobileOpen,close,attendanceOnly=false}) {
  const {user,admin,can}=useAuth();
  const features=useWorkspaceFeatures().data;
  const {pathname}=useLocation();
  const current=navGroups.find(g=>g.items.some(item=>item.path===pathname||pathname.startsWith(item.path+'/')))?.name;
  const [expanded,setExpanded]=useState(current);
  const [short,setShort]=useState(()=>window.matchMedia?.('(max-height: 980px)').matches??false);
  useEffect(()=>{
    const media=window.matchMedia?.('(max-height: 980px)');
    if(!media)return;
    const resize=()=>setShort(media.matches);
    media.addEventListener('change',resize);
    return ()=>media.removeEventListener('change',resize);
  },[]);
  useEffect(()=>{setExpanded(current)},[current,pathname,short,mobileOpen]);
  return <>
    <button aria-label="Close navigation" tabIndex={mobileOpen?0:-1} onClick={close} className={`fixed inset-0 z-40 bg-slate-950/45 transition-opacity lg:hidden ${mobileOpen?'opacity-100':'pointer-events-none opacity-0'}`}/>
    <aside className={`workspace-sidebar fixed inset-y-0 left-0 z-50 flex w-[208px] flex-col bg-brand-900 text-white transition-[width,transform] duration-200 ${mobileOpen?'translate-x-0 visible':'-translate-x-full invisible lg:visible'} lg:w-[var(--sidebar-width)] lg:translate-x-0`} aria-label="Main navigation">
      <div className="relative h-[var(--header-height)] shrink-0 border-b border-white/10 p-2">
        <div className="flex h-full items-center justify-center rounded-lg border border-white/10 bg-white/[0.06]">
          <span className={`text-[22px] font-bold leading-none tracking-tight text-white ${collapsed?'lg:hidden':''}`}>Sophidesk</span>
          {collapsed && <span className="hidden text-[20px] font-bold leading-none text-white lg:inline" title="Sophidesk">S</span>}
        </div>
        <button type="button" onClick={close} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-white/70 hover:bg-white/10 hover:text-white lg:hidden" aria-label="Close menu"><X size={19}/></button>
      </div>
      <nav className="min-h-0 flex-1 overscroll-contain overflow-y-auto overflow-x-hidden px-2 py-4">
        {navGroups.map(group=>{
          const items=group.items.filter(item=>(!attendanceOnly||item.path==='/attendance')&&!(item.agentOnly&&admin)&&routeAllowed(user,item)&&
            (!item.anyPermission||item.anyPermission.some(permission=>can(permission)))&&(!(item.feature||group.feature)||features?.[item.feature||group.feature]===true));
          if(!items.length) return null;
          const props={items,collapsed,close};
          if(group.icon||group.name==='Sales'||(short&&group.name==='Administration')){
            const open=expanded===group.name;
            return <MenuGroup key={group.name} {...props} name={group.name} icon={group.icon} active={current===group.name}
              open={open} toggle={()=>setExpanded(open?null:group.name)}/>;
          }
          return <div key={group.name} className="mb-5">
            <p className={`mb-1.5 px-2 text-[9px] font-bold uppercase tracking-[.12em] text-emerald-100/50 ${collapsed?'lg:hidden':''}`}>{group.name}</p>
            <MenuLinks {...props}/>
          </div>;
        })}
      </nav>
      <div className="shrink-0 border-t border-white/10 p-3"><div className={`text-[10px] tracking-wide text-emerald-50/55 ${collapsed?'lg:text-center':''}`}><span className={collapsed?'lg:hidden':''}>Powered by </span><span className="font-bold tracking-wider text-emerald-50" title="Powered by VOIPBIRD">{collapsed?<><span className="lg:hidden">VOIPBIRD</span><span className="hidden lg:inline">VB</span></>:'VOIPBIRD'}</span></div></div>
    </aside>
  </>;
}
function MenuLinks({items,collapsed,close,hidden=false}) {
  return <div className="space-y-0.5">
    {items.map(({path,title,icon:Icon})=>
      <NavLink key={path} to={path} end={path==='/'} onClick={close} title={title}
        aria-label={title} tabIndex={hidden?-1:undefined}
        className={({isActive})=>`flex min-h-[36px] items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[12px] font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-white ${isActive?'bg-white/15 text-white':'text-emerald-50/75 hover:bg-white/10 hover:text-white'} ${collapsed?'lg:justify-center lg:px-1.5':''}`}>
        <Icon size={17} strokeWidth={1.8} className="shrink-0"/>
        <span className={`whitespace-nowrap ${collapsed?'lg:hidden':''}`}>{title}</span>
      </NavLink>
    )}
  </div>;
}

function MenuGroup({name,icon,items,collapsed,close,active,open,toggle}) {
  const Icon=icon||(name==='Sales'?BriefcaseBusiness:Settings);
  const id=name.toLowerCase().replaceAll(' ','-')+'-menu';
  return <div className="sidebar-group -mt-4 mb-5">
    <button type="button" aria-label={name} title={name} aria-controls={id} aria-expanded={open}
      onClick={toggle}
      className={`flex min-h-10 w-full items-center gap-2.5 rounded-md px-2.5 text-xs font-semibold hover:bg-white/10 focus-visible:outline-white ${active?'text-white bg-white/10':'text-emerald-50/85'} ${collapsed?'lg:justify-center lg:px-0 lg:gap-0':''}`}>
      <Icon size={17} strokeWidth={1.8} className="shrink-0"/>
      <span className={`flex-1 text-left ${collapsed?'lg:hidden':''}`}>{name}</span>
      <ChevronDown size={14} className={`shrink-0 transition-transform duration-200 motion-reduce:transition-none ${open?'rotate-180':''}`}/>
    </button>
    <div id={id} aria-hidden={!open}
      className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none ${open?'grid-rows-[1fr] opacity-100':'grid-rows-[0fr] opacity-0 pointer-events-none'}`}>
      <div className="min-h-0 overflow-hidden">
        <div className={`ml-[18px] mt-1 border-l border-white/15 pl-2 ${collapsed?'lg:ml-0 lg:border-0 lg:pl-0':''}`}>
          <MenuLinks items={items} collapsed={collapsed} close={close} hidden={!open}/>
        </div>
      </div>
    </div>
  </div>;
}
