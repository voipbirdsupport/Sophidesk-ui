import Prompts from './pages/Prompts';
import {Component,useState} from 'react';
import {Route,Routes,Navigate,Link} from 'react-router-dom';
import {useAuth} from './auth/AuthProvider';
import ProtectedRoute from './auth/ProtectedRoute';
import Layout from './layout/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Inbox from './pages/Inbox';
import Tickets from './pages/Tickets';
import TicketDetail from './pages/TicketDetail';
import Reminders from './pages/Reminders';
import SalesSettings from './pages/sales/SalesSettings';
import Inventory from './pages/sales/Inventory';
import Customers from './pages/sales/Customers';
import Estimates from './pages/sales/Estimates';
import Invoices from './pages/sales/Invoices';
import SalesPipeline from './pages/SalesPipeline';
import Users from './pages/Users';
import Roles from './pages/Roles';
import CatalogPage from './pages/CatalogPage';
import Integrations from './pages/Integrations';
import SupportGroups from './pages/SupportGroups';
import WhatsAppBot from './pages/WhatsAppBot';
import AuditLogs from './pages/AuditLogs';
import Profile from './pages/Profile';
import ContactLookup from './pages/ContactLookup';
import Assist from './pages/Assist';
import Reports from './pages/Reports';
import {EmptyState} from './reusable/UI';
class ErrorBoundary extends Component{constructor(p){super(p);this.state={failed:false};}static getDerivedStateFromError(){return {failed:true};}render(){return this.state.failed?<div className="p-8"><EmptyState title="Something went wrong" detail="Reload the page to recover your workspace."><button className="rounded-lg bg-brand-700 px-4 py-2 text-white" onClick={()=>window.location.reload()}>Reload page</button></EmptyState></div>:this.props.children;}}
const guard=(element,permissions=[],admin=false)=><ProtectedRoute permissions={permissions} admin={admin}>{element}</ProtectedRoute>;
function NotFound(){return <EmptyState title="Page not found" detail="The requested page does not exist."><Link className="rounded-lg bg-brand-700 px-4 py-2 text-sm text-white" to="/">Back to dashboard</Link></EmptyState>;}
export default function App(){
  const {sessionId,user}=useAuth();
  const [darkMode,setDarkMode]=useState(()=>{try{return localStorage.getItem('sophidesk.ui.theme')==='dark';}catch{return false;}});
  const toggleDarkMode=()=>setDarkMode(current=>{const next=!current;try{localStorage.setItem('sophidesk.ui.theme',next?'dark':'light');}catch{}return next;});
  const accessKey=JSON.stringify([sessionId||'guest',user?.id||'',user?.extension||'',...(user?.authorities||[]).slice().sort(),'departments',...(user?.departmentIds||[]).slice().sort()]);
  return <div className={darkMode?'theme-dark':''}><ErrorBoundary key={accessKey}><Routes>
    <Route path="/login" element={<Login/>}/>
    <Route element={<ProtectedRoute/>}>
      <Route element={<Layout key={sessionId} darkMode={darkMode} toggleDarkMode={toggleDarkMode}/>}>
        <Route index element={<Dashboard/>}/>
        <Route path="inbox" element={guard(<Inbox/>,['INBOX:READ','TICKETS:READ'])}/>
        <Route path="contacts" element={guard(<ContactLookup/>,['INBOX:READ','TICKETS:READ'])}/>
        <Route path="tickets" element={guard(<Tickets/>,['TICKETS:READ'])}/>
        <Route path="tickets/:id" element={guard(<TicketDetail/>,['TICKETS:READ'])}/>
        <Route path="reminders" element={guard(<Reminders/>,['TICKETS:READ','TASKS:READ'])}/>
        <Route path="assist" element={guard(<Assist/>,['TICKETS:READ'])}/>
        <Route path="reports" element={guard(<Reports/>,['AGENT_PERFORMANCE:READ'])}/>
        <Route path="sales/settings" element={guard(<SalesSettings/>,[],true)}/>
        <Route path="sales/inventory" element={guard(<Inventory/>,['INVENTORY:READ'])}/>
        <Route path="sales/customers" element={guard(<Customers/>,['SALES_DOCUMENTS:READ'])}/>
        <Route path="sales/estimates" element={guard(<Estimates/>,['SALES_DOCUMENTS:READ'])}/>
        <Route path="sales/invoices" element={guard(<Invoices/>,['SALES_DOCUMENTS:READ'])}/>
        <Route path="sales-pipeline" element={guard(<SalesPipeline/>,['SALES_PIPELINE:READ'])}/>
        <Route path="users" element={guard(<Users/>,['USERS:READ'])}/>
        <Route path="roles" element={guard(<Roles/>,['ROLES:READ'])}/>
        <Route path="modules" element={guard(<CatalogPage key="modules" kind="modules"/>,['MODULES:READ'])}/>
        <Route path="departments" element={guard(<CatalogPage key="departments" kind="departments"/>,['DEPARTMENTS:READ'])}/>
        <Route path="integrations" element={guard(<Integrations/>,[],true)}/>
        <Route path="prompts" element={guard(<Prompts/>,[],true)}/>
        <Route path="support-groups" element={guard(<SupportGroups/>,[],true)}/>
        <Route path="whatsapp-bot" element={guard(<WhatsAppBot/>,[],true)}/>
        <Route path="audit" element={guard(<AuditLogs/>,[],true)}/>
        <Route path="profile" element={<Profile/>}/>
        <Route path="*" element={<NotFound/>}/>
      </Route>
    </Route>
  </Routes></ErrorBoundary></div>;
}
