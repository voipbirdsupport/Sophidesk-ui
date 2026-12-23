import test from 'node:test';
import assert from 'node:assert/strict';
import {status,summary,terms,offset,invoiceNo} from '../src/pages/sales/invoiceMath.js';

const day='2026-12-23';
const row={sent:true,date:day,due:day,amount:'150.00',balance:'150.00',currency:'AED'};
test('currency summary separates overdue, today and next 30 days and ignores drafts',()=>{
  const rows=[row,{...row,sent:false},{...row,currency:'USD',balance:'10.00'},
    {...row,due:'2026-12-22',balance:'1.10'},{...row,due:'2027-01-22',balance:'2.20'},
    {...row,due:'2027-01-23',balance:'3.30'},{...row,balance:'0.00',settled:'2026-12-26'}];
  assert.deepEqual(summary(rows,'AED',day),{outstanding:'156.60',late:'1.10',due:'150.00',soon:'2.20',average:3});
  assert.equal(summary(rows,'USD',day).outstanding,'10.00');
  assert.equal(summary(rows,'PKR',day).average,null);
});
test('invoice status tracks partial and final payments',()=>{
  assert.equal(status({...row,sent:false},day),'DRAFT');
  assert.equal(status(row,day),'SENT');
  assert.equal(status({...row,balance:'0.01'},day),'PARTIAL');
  assert.equal(status({...row,balance:'0.01'},'2026-12-24'),'OVERDUE');
  assert.equal(status({...row,balance:'0.00'},'2026-12-24'),'PAID');
});
test('number and terms include leap days and year boundaries',()=>{
  assert.equal(invoiceNo(43),'INV-000043');
  assert.equal(offset('2024-02-28',1),'2024-02-29');
  assert.equal(terms(day,offset(day,30)),'Net 30');
  assert.equal(terms(day,day),'Due on receipt');
});
