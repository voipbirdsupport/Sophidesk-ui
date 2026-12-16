import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {departmentLabel,assigneeLabel,opportunityOwnerLabel} from '../src/utils/recordNames.js';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
test('department and agent names use authorized record fields rather than UUID fragments',()=>{
 const ticket={departmentId:'413d5483-example',departmentName:'Development',assignedUserId:'db8af302-example',assignedUserName:'Zin'};
 assert.equal(departmentLabel(ticket),'Development');assert.equal(assigneeLabel(ticket),'Zin');
});
test('missing labels do not display raw IDs or misrepresent an assigned ticket',()=>{
 assert.equal(departmentLabel({departmentId:'413d5483'}),'Unknown department');
 assert.equal(assigneeLabel({assignedUserId:'db8af302'}),'Unknown user');
 assert.equal(assigneeLabel({assignedUserId:null,assignedUserName:'Old name'}),'SYSTEM');
 assert.equal(opportunityOwnerLabel({ownerId:'1',ownerName:'Waqas'}),'Waqas');
 assert.equal(opportunityOwnerLabel({ownerId:'1'}),'Unknown user');assert.equal(opportunityOwnerLabel({}),'SYSTEM');
});
test('operational directory uses scoped ticket API rather than management API',()=>{
 const hook=read('../src/hooks/useDirectory.jsx'),svc=read('../src/services/ticketService.jsx');
 const scoped=hook.slice(hook.indexOf('export function useDepartments'),hook.indexOf('export function useUsers'));
 assert.match(scoped,/allPages\(tickets\.departmentOptions\)/);assert.doesNotMatch(scoped,/departments\.list|DEPARTMENTS:READ|shortId/);
 assert.match(svc,/get\('\/tickets\/department-options'/);
});
test('all operational pages use record display names without administrative user lookup',()=>{
 for(const page of ['Tickets','TicketDetail','Reminders','SalesPipeline','ContactLookup','Inbox']){
  const source=read(`../src/pages/${page}.jsx`);
  assert.match(source,/utils\/recordNames/);assert.doesNotMatch(source,/useUsers\(/);
 }
 assert.match(read('../src/components/TicketTasks.jsx'),/render:assigneeLabel/);
});
