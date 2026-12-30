import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=f=>readFileSync(new URL('../src/'+f,import.meta.url),'utf8');
test('assignment dropdown is admin-only and uses versioned backend assignment',()=>{
 assert.match(read('pages/Tickets.jsx'),/canAssign\?\[\{key:'assign'/);
 assert.match(read('components/InlineAssignment.jsx'),/tickets.assign\(ticket.id/);
 assert.match(read('components/InlineAssignment.jsx'),/version:ticket.version/);
});
test('main lists keep compact server-side date selection and custom fields',()=>{
 for(const f of ['pages/Tickets.jsx','pages/SalesPipeline.jsx']){
  const s=read(f);assert.match(s,/\.\.\.date.params/);assert.match(s,/date.key/);assert.match(s,/<DateRange date=\{date\}/);assert.match(s,/<DateRangeFields date=\{date\}/);
 }
});
test('history and other lists request all dates without redundant controls',()=>{
 for(const f of ['pages/Inbox.jsx','pages/Reminders.jsx','pages/AuditLogs.jsx','pages/ContactLookup.jsx','components/TicketTasks.jsx','components/CommunicationHistory.jsx','components/GraphThreadHistory.jsx','components/ReplyPanel.jsx','components/CustomerProfilePanel.jsx']){
  const s=read(f);assert.match(s,/range:'all'/);assert.doesNotMatch(s,/useDateRange|<DateRange/);
 }
 assert.match(read('components/GraphThreadHistory.jsx'),/if\(!rows.length&&!q.data\?\.totalElements\)return null/);
});
test('unassigned system and old dates are explicit',()=>{
 const s=read('reusable/DateRange.jsx');assert.match(s,/mode:'today'/);assert.match(s,/range:'all'/);assert.match(s,/from:value.from,to:value.to/);
});
