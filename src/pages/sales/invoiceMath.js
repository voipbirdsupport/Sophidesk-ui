import {decimal} from './pricing.js';

export const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Dubai'}).format(new Date());
export const invoiceNo=n=>'INV-'+String(n).padStart(6,'0');
export const methods=['Bank transfer','Cash','Card','Cheque','Other'];
export function days(start,end){
  return (Date.parse(end)-Date.parse(start))/86400000;
}
export function offset(date,count){
  return date?new Date(Date.parse(date)+count*86400000).toISOString().slice(0,10):'';
}
export function terms(date,due){
  const count=days(date,due);
  return count===0?'Due on receipt':[7,15,30,45,60,90].includes(count)?'Net '+count:'Custom';
}
export function cents(value){
  const [whole,fraction='']=String(value).split('.');
  return BigInt(whole+fraction.padEnd(2,'0'));
}
export function status(row,day=today()){
  if(!row.sent)return 'DRAFT';
  if(cents(row.balance)===0n)return 'PAID';
  if(row.due<day)return 'OVERDUE';
  return cents(row.balance)<cents(row.amount)?'PARTIAL':'SENT';
}
export function summary(rows,currency,day=today()){
  let outstanding=0n,due=0n,soon=0n,late=0n,elapsed=0,count=0;
  for(const r of rows){
    if(!r.sent||r.currency!==currency)continue;
    const balance=cents(r.balance);
    if(!balance){
      if(r.settled){count++;elapsed+=days(r.date,r.settled)}
      continue;
    }
    outstanding+=balance;
    const diff=days(day,r.due);
    if(diff<0)late+=balance;
    else if(diff===0)due+=balance;
    else if(diff<=30)soon+=balance;
  }
  return {outstanding:decimal(outstanding),due:decimal(due),soon:decimal(soon),late:decimal(late),average:count?Math.round(elapsed/count):null};
}
