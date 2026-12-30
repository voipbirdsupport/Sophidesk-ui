import {useState} from 'react';
import {Field,Input,Select,Textarea,Panel,SectionTitle,SearchInput} from '../../reusable/UI';
import DataTable from '../../reusable/DataTable';
import {usePage} from '../../hooks/useQuery';

export const currencies=['AED','USD','INR','PKR'];
export const formGrid='grid gap-4 sm:grid-cols-2 lg:grid-cols-3';
export const linkStyle='text-left font-semibold text-brand-700 hover:underline break-words';
export function Choice({values,...props}){
  return <Select {...props} options={values.map(value=>({value,label:value}))}/>;
}
export function Fields({value,set,fields}){
  return <div className={formGrid}>{fields.map(([key,label,kind,props={}])=>{
    const input={value:value[key]??'',onChange:e=>set(key,e.target.value),...props};
    return <Field key={key} label={label} required={props.required}>
      {Array.isArray(kind)?<Choice values={kind} {...input}/>:
        kind==='area'?<Textarea maxLength={2000} {...input}/>:
        <Input maxLength={160} type={kind||'text'} {...input}/>}
    </Field>;
  })}</div>;
}
export function Section({title,children,action}){
  return <Panel><SectionTitle title={title}>{action}</SectionTitle><div className="space-y-4 p-4 sm:p-5">{children}</div></Panel>;
}
export function Directory({query,columns,placeholder,empty,filter,actions,extra,bulkDelete}){
  const [search,setSearch]=useState('');
  const pager=usePage();
  const list=(query.data||[]).filter(row=>filter(row,search.trim().toLowerCase()));
  const {page,size}=pager;
  const data={content:list.slice(page*size,(page+1)*size),totalElements:list.length,totalPages:Math.ceil(list.length/size),page,size};
  return <DataTable query={{...query,data:query.data?data:null}} columns={columns} pager={pager}
    actions={actions} bulkDelete={bulkDelete} emptyTitle={search?'No matches':empty} emptyDetail={search?'Try a shorter search.':'New records will appear here.'}
    toolbar={<><SearchInput className="flex-1 min-w-[12rem]" value={search} onChange={v=>{setSearch(v);pager.reset()}} placeholder={placeholder}/>{extra}</>}/>;
}
