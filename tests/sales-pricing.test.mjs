import test from 'node:test';
import assert from 'node:assert/strict';
import {totals,money} from '../src/pages/sales/pricing.js';

const line={quantity:'1',rate:'230',tax:'5',discount:'0'};
test('estimate example and grouped tax',()=>{
  const s=totals({lines:[line,{...line,rate:'320'}]});
  assert.equal(s.amount,'577.50');
  assert.deepEqual(s.groups,[{rate:'5.00',base:'550.00',vat:'27.50'}]);
});
test('inclusive discount and fractional quantities',()=>{
  const s=totals({inclusive:true,lines:[{...line,quantity:'0.50',rate:'210',discount:'10'}]});
  assert.deepEqual([s.amount,s.tax,s.subtotal],['94.50','4.50','90.00']);
});
test('round half up per line without floating point',()=>{
  assert.equal(totals({lines:[{...line,rate:'0.10'}]}).amount,'0.11');
  assert.equal(totals({lines:[{...line,rate:'999999999999.99',quantity:'999999.99',tax:0}]}).amount,'999999989999990000.00');
  assert.equal(money('PKR','-1234.5'),'PKR -1,234.50');
});
