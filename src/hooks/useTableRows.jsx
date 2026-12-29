import {useState} from 'react';
import {usePage} from './useQuery';

export function useTableRows(rows,searchText){
  const [search,setSearch]=useState('');
  const pager=usePage();
  const term=search.trim().toLowerCase();
  const matching=term?rows.filter(row=>searchText(row).toLowerCase().includes(term)):rows;
  const totalPages=Math.ceil(matching.length/pager.size);
  const page=Math.min(pager.page,Math.max(0,totalPages-1));
  return {
    search,
    setSearch:value=>{setSearch(value);pager.reset();},
    pager,
    pageInfo:{totalPages,totalElements:matching.length},
    rows:matching.slice(page*pager.size,(page+1)*pager.size),
  };
}
