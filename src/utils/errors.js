export function errorText(e){
  const status=e?.response?.status, body=e?.response?.data;
  if(status===401)return 'Authentication failed or your session expired.';
  if(status===403)return 'Access denied. Your permissions may have changed.';
  if(status===409)return typeof body?.message==='string'?body.message:'This record changed or conflicts with existing data. Refresh and try again.';
  if(status===429)return 'Too many requests. Please try again shortly.';
  if(status>=500)return 'The server could not complete this request.';
  if(typeof body?.message==='string')return body.message;
  if(e?.code==='ERR_NETWORK')return 'Cannot reach the backend. Check the network and API configuration.';
  if(e?.code==='ECONNABORTED')return 'Request timed out. Verify its outcome before trying again.';
  return e?.message||'Something went wrong.';
}
