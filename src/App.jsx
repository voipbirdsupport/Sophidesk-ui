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
import Todos from './pages/Todos';
import Employees from './pages/Employees';
import EmployeePayroll from './pages/EmployeePayroll';
import Attendance from './pages/Attendance';
import WorkspaceModules from './pages/WorkspaceModules';
import {FeatureGate,WorkspaceFeaturesProvider} from './features/WorkspaceFeatures';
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
      <Route element={<WorkspaceFeaturesProvider key={sessionId}><Layout darkMode={darkMode} toggleDarkMode={toggleDarkMode}/></WorkspaceFeaturesProvider>}>
        <Route index element={<Dashboard/>}/>
        <Route path="inbox" element={guard(<Inbox/>,['INBOX:READ','TICKETS:READ'])}/>
        <Route path="contacts" element={guard(<ContactLookup/>,['INBOX:READ','TICKETS:READ'])}/>
        <Route path="tickets" element={guard(<Tickets/>,['TICKETS:READ'])}/>
        <Route path="tickets/:id" element={guard(<TicketDetail/>,['TICKETS:READ'])}/>
        <Route path="reminders" element={guard(<Reminders/>,['TICKETS:READ','TASKS:READ'])}/>
        <Route path="todos" element={guard(<Todos/>,['TODOS:READ'])}/>
        <Route path="employees" element={guard(<FeatureGate code="EMPLOYEES"><Employees/></FeatureGate>,['EMPLOYEES:READ'])}/>
        <Route path="leave-payroll" element={<FeatureGate code="EMPLOYEES"><EmployeePayroll/></FeatureGate>}/>
        <Route path="payroll" element={guard(<FeatureGate code="EMPLOYEES"><EmployeePayroll view="pay"/></FeatureGate>,['PAYROLL:READ'])}/>
        <Route path="leave" element={guard(<FeatureGate code="EMPLOYEES"><EmployeePayroll view="leave"/></FeatureGate>,['LEAVE_REVIEW:READ'])}/>
        <Route path="my-payroll" element={guard(<FeatureGate code="EMPLOYEES"><EmployeePayroll view="myPayroll"/></FeatureGate>,['EMPLOYEE_SELF:READ'])}/>
        <Route path="my-leave" element={guard(<FeatureGate code="EMPLOYEES"><EmployeePayroll view="myLeave"/></FeatureGate>,['EMPLOYEE_SELF:READ'])}/>
        <Route path="attendance" element={<FeatureGate code="ATTENDANCE"><Attendance/></FeatureGate>}/>
        <Route path="workspace-modules" element={guard(<WorkspaceModules/>,[],true)}/>
        <Route path="assist" element={guard(<Assist/>,['TICKETS:READ','ASSIST:READ'])}/>
        <Route path="reports" element={guard(<Reports/>,['AGENT_PERFORMANCE:READ'])}/>
        <Route path="sales/settings" element={guard(<FeatureGate code="SALES"><SalesSettings/></FeatureGate>,[],true)}/>
        <Route path="sales/inventory" element={guard(<FeatureGate code="SALES"><Inventory/></FeatureGate>,['INVENTORY:READ'])}/>
        <Route path="sales/customers" element={guard(<FeatureGate code="SALES"><Customers/></FeatureGate>,['SALES_DOCUMENTS:READ'])}/>
        <Route path="sales/estimates" element={guard(<FeatureGate code="SALES"><Estimates/></FeatureGate>,['SALES_DOCUMENTS:READ'])}/>
        <Route path="sales/invoices" element={guard(<FeatureGate code="SALES"><Invoices/></FeatureGate>,['SALES_DOCUMENTS:READ'])}/>
        <Route path="sales-pipeline" element={guard(<FeatureGate code="SALES"><SalesPipeline/></FeatureGate>,['SALES_PIPELINE:READ'])}/>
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
