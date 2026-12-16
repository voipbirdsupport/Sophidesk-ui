import {get} from './helpers';
export const performance={report:(params,signal)=>get('/reports/agent-performance',params,signal)};
