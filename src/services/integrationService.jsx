import {crud,post} from './helpers';
import api from './apiClient';
export const integrations={...crud('/integrations'),graphSetup:id=>api.get(`/integrations/${id}/graph-setup`).then(r=>r.data),graphAuthorize:id=>post(`/integrations/${id}/graph-authorize`,null),testEmail:id=>api.post(`/integrations/${id}/test-email`,null,{timeout:90000}).then(r=>r.data),rotate:(id,version)=>post(`/integrations/${id}/rotate-webhook-key`,{version})};
