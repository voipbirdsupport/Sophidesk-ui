import {useEffect,useState} from 'react';
import {Package,Eye,Pencil,Trash2,Plus,RefreshCw} from 'lucide-react';
import {useAuth} from '../../auth/AuthProvider';
import {usePage,useQuery} from '../../hooks/useQuery';
import {Button,Field,IconButton,Input,PageHeader,SearchInput,Select} from '../../reusable/UI';
import DataTable from '../../reusable/DataTable';
import Modal,{ConfirmModal} from '../../reusable/Modal';
import {useMutation} from '../../hooks/useMutation';
import RecordEditor from '../../reusable/RecordEditor';
import {inventory} from '../../services/inventoryService';

const currencies=['AED','USD','INR','PKR'].map(value=>({value,label:value}));
const amount=new Intl.NumberFormat('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const columns=[
  {key:'product',label:'Product',render:item=>
    <span className="flex min-w-0 items-center gap-3 font-semibold text-ink">
      <span className="rounded-lg bg-brand-50 p-2 text-brand-700"><Package size={17}/></span>
      <span className="break-all">{item.product}</span>
    </span>},
  {key:'currency',label:'Currency',render:item=>
    <span className="rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">{item.currency}</span>},
  {key:'rate',label:'Unit rate',render:item=>
    <span className="font-semibold tabular-nums">{amount.format(item.rate)}</span>}
];

export default function Inventory() {
  const {can}=useAuth();
  const create=can('INVENTORY:CREATE');
  const pager=usePage();
  const [view,inspect]=useState(null);
  const [editing,setEditing]=useState(null);
  const [removing,setRemoving]=useState(null);
  const removal=useMutation();
  const update=can('INVENTORY:UPDATE'), remove=can('INVENTORY:DELETE');
  const [input,setInput]=useState('');
  const [search,setSearch]=useState('');
  const {page,size,setPage}=pager;
  useEffect(()=>{
    const timer=setTimeout(()=>{setSearch(input.trim());setPage(0);},250);
    return ()=>clearTimeout(timer);
  },[input,setPage]);
  const query=useQuery(signal=>inventory.list({page,size,search},signal),
    JSON.stringify(['inventory',page,size,search]));
  function saved(){
    setInput('');
    setSearch('');
    setPage(0);
    query.reload();
  }
  return <>
    <PageHeader eyebrow="Sales" title="Inventory" description="Products and their selling rates.">
      {create&&<Button icon={Plus} onClick={()=>setEditing({product:'',currency:'AED',rate:''})}>Add item</Button>}
    </PageHeader>
    <DataTable bulkDelete={remove?{remove:row=>inventory.remove(row),label:row=>row.name||row.product,detail:'Selected inventory items will be deleted. Referenced items are protected.'}:undefined} query={query} pager={pager} columns={columns}
      actions={row=><>
        <IconButton title={'View '+row.product} icon={Eye} onClick={()=>inspect(row)}/>
        {update&&<IconButton title={'Edit '+row.product} icon={Pencil} onClick={()=>setEditing(row)}/>}
        {remove&&<IconButton title={'Delete '+row.product} icon={Trash2} onClick={()=>{removal.clear();setRemoving(row)}}/>}
      </>}
      emptyTitle={search?'No matching products':'No items yet'}
      emptyDetail={search?'Try a different product name.':create?'Add your first product and choose a currency.':'Products will appear here when added.'}
      toolbar={<>
        <SearchInput value={input} onChange={value=>setInput(value.slice(0,160))} placeholder="Search products" className="flex-1"/>
        <IconButton title="Refresh inventory" icon={RefreshCw} onClick={query.reload}/>
      </>}/>
    {removing&&remove&&<ConfirmModal title="Delete item?" confirmText="Delete item"
      detail={`Remove ${removing.product} (${removing.currency}) from inventory? Saved estimates will keep their original prices.`}
      error={removal.error} busy={removal.busy} onClose={()=>setRemoving(null)}
      onConfirm={()=>removal.run(()=>inventory.remove(removing),()=>{setRemoving(null);query.reload()},'Item deleted')}/>}
    {view&&<Modal title="Item details" onClose={()=>inspect(null)}><strong>{view.product}</strong><p>Unit rate · {view.currency} {amount.format(view.rate)}</p></Modal>}
    {editing&&(editing.id?update:create)&&<RecordEditor title={editing.id?'Edit item':'Add item'}
      saveLabel={editing.id?'Save changes':'Create item'} message={editing.id?'Item updated':'Item created'}
      initial={editing} onClose={()=>setEditing(null)} onDone={editing.id?query.reload:saved}
      onSave={({product,currency,rate})=>{
        const body={product:product.trim(),currency,rate};
        return editing.id?inventory.update(editing,body):inventory.create(body);
      }}
      render={(item,set)=><>
        <Field label="Product name" required>
          <Input required maxLength={160} pattern=".*\S.*" title="Enter a product name" placeholder="e.g. IP phone"
            value={item.product} onChange={e=>set('product',e.target.value)}/>
        </Field>
        <div className="grid grid-cols-[6rem_minmax(0,1fr)] gap-3">
          <Field label="Currency" required>
            <Select options={currencies} value={item.currency} onChange={e=>set('currency',e.target.value)}/>
          </Field>
          <Field label="Unit rate" required>
            <Input required inputMode="decimal" placeholder="0.00" pattern="[0-9]{1,12}([.][0-9]{1,2})?"
              title="Enter a non-negative amount with up to 12 digits and two decimal places"
              value={item.rate} onChange={e=>set('rate',e.target.value)}/>
          </Field>
        </div>
      </>}/>}
  </>;
}
