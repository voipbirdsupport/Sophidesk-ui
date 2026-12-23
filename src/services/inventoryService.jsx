import {get,post} from './helpers';

const path='/inventory/items';
export const inventory={
  list:(params,signal)=>get(path,params,signal),
  create:item=>post(path,item)
};
