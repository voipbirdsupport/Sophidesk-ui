import api from './apiClient';
export const get=(path,params,signal)=>api.get(path,{params,signal}).then(r=>r.data);
export const post=(path,body)=>api.post(path,body).then(r=>r.data);
export const put=(path,body)=>api.put(path,body).then(r=>r.data);
export const patch=(path,body)=>api.patch(path,body).then(r=>r.data);
export const del=path=>api.delete(path).then(r=>r.data);
export const crud=path=>({list:(params,signal)=>get(path,params,signal),get:id=>get(`${path}/${id}`),create:body=>post(path,body),update:(id,body)=>put(`${path}/${id}`,body),remove:id=>del(`${path}/${id}`)});
export async function allPages(list,params={}){let rows=[],page=0,result;do{result=await list({...params,page,size:100});rows.push(...result.content);page++;}while(page<result.totalPages);return rows;}
