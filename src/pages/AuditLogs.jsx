import {useState} from 'react';
import {RefreshCw} from 'lucide-react';
import {audit} from '../services/identityService';
import {useQuery,usePage} from '../hooks/useQuery';
import {useUsers} from '../hooks/useDirectory';
import {PageHeader,Button,SearchInput} from '../reusable/UI';
import DataTable from '../reusable/DataTable';
import {dateTime,label,shortId} from '../utils/format';
export default function AuditLogs(){const pager=usePage();const people=useUsers();const [qText,setQText]=useState('');const q=useQuery(s=>audit.list({range:'all',page:pager.page,size:pager.size},s),`audit:${pager.page}:${pager.size}`);const rows=(q.data?.content||[]).filter(r=>[r.action,r.entityType,r.entityId,r.actorId,people.name(r.actorId)].some(v=>String(v||'').toLowerCase().includes(qText.toLowerCase())));return <><PageHeader title="Audit logs" description="Review administrative and operational changes recorded by the backend." eyebrow="Administration"><Button variant="secondary" icon={RefreshCw} onClick={q.reload}>Refresh</Button></PageHeader><DataTable query={q} pager={pager} rows={rows} columns={[{key:'action',label:'Action',render:r=><span className="font-semibold text-ink">{label(r.action)}</span>},{key:'entityType',label:'Entity',render:r=>label(r.entityType)},{key:'entityId',label:'Entity ID',render:r=><span title={r.entityId} className="font-mono text-xs">{shortId(r.entityId)}</span>},{key:'actorId',label:'Actor',render:r=>r.actorId?people.name(r.actorId):'System'},{key:'occurredAt',label:'Time (GST)',render:r=>dateTime(r.occurredAt)}]} toolbar={<><SearchInput value={qText} onChange={setQText} placeholder="Search current page" className="w-full sm:max-w-xs"/></>}/></>;}
