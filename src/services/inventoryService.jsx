import {get,post,put,del} from './helpers';

const path='/inventory/items';
export const inventory={
  list:(params,signal)=>get(path,params,signal),
  create:item=>post(path,item),
  update:(row,item)=>put(`${path}/${row.id}?version=${row.version}`,item),
  remove:row=>del(`${path}/${row.id}?version=${row.version}`)
};
