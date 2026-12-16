import {get,post} from './helpers';
export const callFollowups={pending:signal=>get('/call-followups',undefined,signal),acknowledge:eventId=>post(`/call-followups/${eventId}/acknowledge`)};
