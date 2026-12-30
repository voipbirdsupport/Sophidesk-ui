import {useEffect,useRef,useState} from 'react';
import {ChevronLeft,ChevronRight,ChevronsLeft,ChevronsRight,Trash2} from 'lucide-react';
import {Button,EmptyState,IconButton,QueryState,Select} from './UI';
import {ConfirmModal} from './Modal';
import {errorText} from '../utils/errors';
export function Pagination({pageInfo,pager}){useEffect(()=>{if(pageInfo&&pager&&pager.page>=Math.max(1,pageInfo.totalPages||0))pager.setPage(Math.max(0,(pageInfo.totalPages||0)-1));},[pageInfo?.totalPages,pager?.page]);if(!pageInfo||!pager)return null;const {page,size,setPage,setSize}=pager;const total=pageInfo.totalElements||0;const max=Math.max(0,(pageInfo.totalPages||0)-1);return <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-xs text-slate-500"><div className="flex items-center gap-2"><span>{total?`${page*size+1}–${Math.min(total,(page+1)*size)} of ${total}`:'0 records'}</span><div className="w-[76px]"><Select aria-label="Rows per page" options={[10,25,50,100].map(n=>({value:String(n),label:String(n)}))} value={String(size)} onChange={e=>setSize(Number(e.target.value))}/></div></div><div className="flex items-center gap-0.5"><IconButton title="First page" icon={ChevronsLeft} disabled={page===0} onClick={()=>setPage(0)}/><IconButton title="Previous page" icon={ChevronLeft} disabled={page===0} onClick={()=>setPage(page-1)}/><span className="px-2 font-semibold tabular-nums">{page+1} / {max+1}</span><IconButton title="Next page" icon={ChevronRight} disabled={page>=max} onClick={()=>setPage(page+1)}/><IconButton title="Last page" icon={ChevronsRight} disabled={page>=max} onClick={()=>setPage(max)}/></div></div>;}

function SelectionCheckbox({partial=false,...props}){
  const ref=useRef(null);
  useEffect(()=>{if(ref.current)ref.current.indeterminate=partial;},[partial]);
  return <input ref={ref} type="checkbox" className="h-4 w-4 shrink-0 rounded accent-brand-700" {...props}/>;
}

export default function DataTable({
  columns,query,pager,rows,pageInfo=query?.data,actions,rowKey='id',emptyTitle='No records found',
  emptyDetail='New records will appear here.',mobileTitle,toolbar,tableClassName='',actionsClassName='',bulkDelete,
}){
  const items=rows||query?.data?.content||[];
  const render=(col,row)=>col.render?col.render(row):row[col.key]??'—';
  const eligible=bulkDelete?items.filter(row=>!bulkDelete.canDelete||bulkDelete.canDelete(row)):[];
  const scope=JSON.stringify([pager?.page,pager?.size,eligible.map(row=>row[rowKey]).sort()]);
  const [selection,setSelection]=useState({scope:null,ids:new Set()});
  const [confirm,setConfirm]=useState(null);
  const [busy,setBusy]=useState(false);
  const [result,setResult]=useState(null);
  const inFlight=useRef(false);
  const ids=selection.scope===scope?selection.ids:new Set();
  const selected=eligible.filter(row=>ids.has(row[rowKey]));
  const selectable=eligible.length>0;
  const action=bulkDelete?.action||'Delete';
  const pastTense=bulkDelete?.pastTense||'deleted';
  const allSelected=selectable&&selected.length===eligible.length;
  const blocked=busy||query?.loading;
  const eligibleIds=new Set(eligible.map(row=>row[rowKey]));
  useEffect(()=>{setSelection({scope,ids:new Set()});},[scope]);

  function toggle(id,checked){
    const next=new Set(ids);
    if(checked)next.add(id);
    else next.delete(id);
    setSelection({scope,ids:next});
  }

  async function removeSelected(){
    if(inFlight.current||confirm?.scope!==scope||blocked)return;
    inFlight.current=true;
    setBusy(true);
    const failed=[];
    try{
      for(const row of confirm.rows){
        try{await bulkDelete.remove(row);}
        catch(error){
          failed.push({label:bulkDelete.label?.(row)||'Record',detail:errorText(error)});
        }
      }
      setConfirm(null);
      setSelection({scope,ids:new Set()});
      setResult({removed:confirm.rows.length-failed.length,failed,pastTense});
      (bulkDelete.onDone||query?.reload)?.();
    }finally{
      inFlight.current=false;
      setBusy(false);
    }
  }

  function selectAll(){
    return <SelectionCheckbox
      aria-label="Select all eligible rows on this page" checked={allSelected}
      partial={selected.length>0&&!allSelected} disabled={blocked}
      onChange={event=>setSelection({scope,ids:new Set(event.target.checked?eligibleIds:[])})}/>;
  }

  function selectRow(row){
    const id=row[rowKey];
    if(!eligibleIds.has(id))return null;
    return <SelectionCheckbox checked={ids.has(id)} disabled={blocked}
      aria-label={`Select ${bulkDelete.label?.(row)||'row '+id}`}
      onChange={event=>toggle(id,event.target.checked)}/>;
  }

  return <div className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-panel">
    {toolbar&&<div className="flex flex-wrap items-center gap-3 border-b border-slate-100 p-4">{toolbar}</div>}
    {result&&<div role={result.failed.length?'alert':'status'} className="space-y-1 border-b border-slate-100 px-4 py-3 text-sm">
      <p>{result.removed} {result.pastTense}{result.failed.length?` · ${result.failed.length} could not be ${result.pastTense}`:''}.</p>
      {!!result.failed.length&&<ul className="list-disc space-y-1 break-words pl-5 text-red-800">
        {result.failed.slice(0,5).map(({label,detail},index)=><li key={index}>{label}{detail?` — ${detail}`:''}</li>)}
      </ul>}
    </div>}
    <QueryState query={query||{}}>
      {items.length===0?<EmptyState title={emptyTitle} detail={emptyDetail}/>:<>
        {selectable&&<div className={`flex flex-wrap items-center gap-3 border-b border-slate-100 px-4 py-2 ${selected.length?'':'md:hidden'}`}>
          <label className="flex items-center gap-2 text-xs md:hidden">{selectAll()} Select all on this page</label>
          {selected.length>0&&<>
            <span className="text-sm tabular-nums">{selected.length} selected</span>
            <Button variant="danger" icon={Trash2} disabled={blocked} onClick={()=>{
              setResult(null);
              setConfirm({scope,rows:selected});
            }}>{action} selected</Button>
          </>}
        </div>}
        <div className="hidden overflow-x-auto md:block">
          <table className={`w-full border-collapse text-left text-sm ${tableClassName}`}>
            <thead className="bg-brand-900 text-white"><tr>
              {selectable&&<th scope="col" className="w-10 px-2.5 py-2">{selectAll()}</th>}
              {columns.map(c=><th key={c.key} scope="col" className={`whitespace-nowrap px-2.5 py-2 text-[11px] font-semibold tracking-wide ${c.className||''}`}>{c.label}</th>)}
              {actions&&<th scope="col" className={`px-2.5 py-2 text-right text-[11px] font-semibold ${actionsClassName}`}>Actions</th>}
            </tr></thead>
            <tbody className="divide-y divide-slate-100">{items.map(row=><tr key={row[rowKey]} className={`transition-colors hover:bg-slate-50 ${ids.has(row[rowKey])?'bg-brand-50':''}`}>
              {selectable&&<td className="px-2.5 py-2">{selectRow(row)}</td>}
              {columns.map(c=><td key={c.key} className={`px-2.5 py-2 align-middle break-words text-slate-700 ${c.cellClass||''}`}>{render(c,row)}</td>)}
              {actions&&<td className="px-2.5 py-2"><div className="flex justify-end gap-0">{actions(row)}</div></td>}
            </tr>)}</tbody>
          </table>
        </div>
        <div className="divide-y divide-slate-100 md:hidden">{items.map(row=><article key={row[rowKey]}
          className={`space-y-3 p-4 ${ids.has(row[rowKey])?'bg-brand-50':''}`}>
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 items-start gap-2 text-sm font-semibold text-ink">
              {selectable&&selectRow(row)}<div className="min-w-0">{mobileTitle?mobileTitle(row):render(columns[0],row)}</div>
            </div>
            {actions&&<div className="flex shrink-0 flex-wrap gap-1">{actions(row)}</div>}
          </div>
          <dl className="grid grid-cols-2 gap-x-3 gap-y-3">{columns.slice(1).map(c=><div className="min-w-0" key={c.key}>
            <dt className="text-[11px] font-medium text-slate-500">{c.label}</dt>
            <dd className="mt-1 break-words text-xs text-slate-700">{render(c,row)}</dd>
          </div>)}</dl>
        </article>)}</div>
      </>}
      <Pagination pageInfo={pageInfo} pager={pager}/>
    </QueryState>
    {confirm&&<ConfirmModal title={`${action} ${confirm.rows.length} selected ${confirm.rows.length===1?'record':'records'}?`}
      detail={confirm.scope!==scope?'The table changed. Close this dialog and select the rows again.':bulkDelete?.detail}
      busy={busy} confirmText={`${action} selected`} onClose={()=>setConfirm(null)} onConfirm={removeSelected}
      disabled={confirm.scope!==scope||blocked}/>}
  </div>;
}
