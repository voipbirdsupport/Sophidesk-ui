
import {Clock,ContactRound,ListTodo,Monitor,Settings,Package,Contact,FileText,Receipt,LayoutDashboard,Inbox,Ticket,CalendarClock,ChartNoAxesCombined,Users,ShieldCheck,Boxes,Building2,PlugZap,ScrollText,BarChart3,Bot} from 'lucide-react';
export const navGroups=[{name:'Workspace',items:[{path:'/',title:'Dashboard',icon:LayoutDashboard},{path:'/inbox',title:'Omnichannel inbox',icon:Inbox,permissions:['INBOX:READ','TICKETS:READ']},{path:'/tickets',title:'Tickets',icon:Ticket,permissions:['TICKETS:READ']},{path:'/assist',title:'Assist',icon:Monitor,permissions:['TICKETS:READ','ASSIST:READ']},{path:'/reminders',title:'Task reminders',icon:CalendarClock,permissions:['TICKETS:READ','TASKS:READ']},{path:'/todos',title:'To-do',icon:ListTodo,permissions:['TODOS:READ']},{path:'/reports',title:'Agent performance',icon:BarChart3,permissions:['AGENT_PERFORMANCE:READ']}]},{name:'People',items:[
  {path:'/my-payroll',title:'My Payroll',icon:Receipt,agentOnly:true,permissions:['EMPLOYEE_SELF:READ'],feature:'EMPLOYEES'},
  {path:'/my-leave',title:'My Leave',icon:CalendarClock,agentOnly:true,permissions:['EMPLOYEE_SELF:READ'],feature:'EMPLOYEES'},
  {path:'/attendance',title:'Attendance',icon:Clock,anyPermission:['ATTENDANCE:READ','ATTENDANCE_REVIEW:READ'],feature:'ATTENDANCE'},
]},{name:'Employee Management',icon:ContactRound,feature:'EMPLOYEES',items:[
  {path:'/employees',title:'Employees',icon:Users,permissions:['EMPLOYEES:READ']},
  {path:'/payroll',title:'Payroll',icon:Receipt,permissions:['PAYROLL:READ']},
  {path:'/leave',title:'Leave',icon:CalendarClock,permissions:['LEAVE_REVIEW:READ']},
]},{name:'Sales',feature:'SALES',items:[
  {path:'/sales/inventory',title:'Inventory',icon:Package,permissions:['INVENTORY:READ']},
  {path:'/sales/customers',title:'Customers',icon:Contact,permissions:['SALES_DOCUMENTS:READ']},
  {path:'/sales/estimates',title:'Estimates',icon:FileText,permissions:['SALES_DOCUMENTS:READ']},
  {path:'/sales/invoices',title:'Invoices',icon:Receipt,permissions:['SALES_DOCUMENTS:READ']},
  {path:'/sales/settings',title:'Sales settings',icon:Settings,admin:true},
  {path:'/sales-pipeline',title:'Sales pipeline',icon:ChartNoAxesCombined,permissions:['SALES_PIPELINE:READ']},
]},{name:'Administration',items:[{path:'/users',title:'Users',icon:Users,permissions:['USERS:READ']},{path:'/roles',title:'Roles',icon:ShieldCheck,permissions:['ROLES:READ']},{path:'/workspace-modules',title:'Workspace modules',icon:Settings,admin:true},{path:'/modules',title:'Modules',icon:Boxes,permissions:['MODULES:READ']},{path:'/departments',title:'Departments',icon:Building2,permissions:['DEPARTMENTS:READ']},{path:'/integrations',title:'Integrations',icon:PlugZap,admin:true},{path:'/prompts',title:'Prompts',icon:Bot,admin:true},{path:'/support-groups',title:'WhatsApp groups',icon:Users,admin:true},{path:'/whatsapp-bot',title:'WhatsApp Bot',icon:Bot,admin:true},{path:'/audit',title:'Audit logs',icon:ScrollText,admin:true}]}];
