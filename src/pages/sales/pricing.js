// Integer hundredths for quantities, percentages and monetary units.
function units(value){
  const [whole,fraction='']=String(value??0).split('.');
  if(!/^\d{1,12}$/.test(whole)||!/^\d{0,2}$/.test(fraction)) return 0n;
  return BigInt(whole+fraction.padEnd(2,'0'));
}
const rounded=(n,d)=>(n+d/2n)/d;
export const decimal=n=>String(n/100n)+'.'+String(n%100n).padStart(2,'0');
export function money(code,value){
  const [whole,part='']=String(value).split('.');
  return code+' '+whole.replace(/\B(?=(\d{3})+(?!\d))/g,',')+'.'+part.padEnd(2,'0').slice(0,2);
}
export function totals(doc){
  let subtotal=0n,tax=0n;
  const groups=new Map();
  const lines=doc.lines.map(l=>{
    const rate=units(l.tax), discount=units(l.discount);
    const net=rounded(units(l.quantity)*units(l.rate)*(10000n-(discount>10000n?10000n:discount)),1000000n);
    const vat=rounded(net*rate,doc.inclusive?10000n+rate:10000n);
    const base=doc.inclusive?net-vat:net;
    subtotal+=base;
    tax+=vat;
    const group=groups.get(rate)||{base:0n,vat:0n};
    groups.set(rate,{base:group.base+base,vat:group.vat+vat});
    return {amount:decimal(base+vat),vat:decimal(vat)};
  });
  return {lines,subtotal:decimal(subtotal),tax:decimal(tax),amount:decimal(subtotal+tax),
    groups:[...groups].map(([rate,g])=>({rate:decimal(rate),base:decimal(g.base),vat:decimal(g.vat)}))};
}
