import {Navigate,Outlet,useLocation} from 'react-router-dom';
import {useAuth} from './AuthProvider';
import {routeAllowed} from '../utils/permissions';
import {Button,EmptyState,Spinner} from '../reusable/UI';
import {ShieldAlert} from 'lucide-react';
export default function ProtectedRoute({permissions=[],admin=false,children}){
  const auth=useAuth();const location=useLocation();
  if(!auth.sessionId)return <Navigate to="/login" replace state={{from:location.pathname+location.search}}/>;
  if(auth.loading)return <div className="min-h-[40vh] grid place-items-center"><Spinner label="Verifying access"/></div>;
  if(!auth.user)return <div className="p-6 max-w-xl mx-auto"><EmptyState icon={ShieldAlert} title="Session unavailable" detail={auth.error}><Button onClick={auth.reload}>Try again</Button><Button variant="secondary" onClick={()=>auth.logout()}>Sign out</Button></EmptyState></div>;
  if(!routeAllowed(auth.user,{permissions,admin}))return <EmptyState icon={ShieldAlert} title="Access denied" detail="Your role does not have permission to open this module. Contact your administrator."/>;
  return children||<Outlet/>;
}
