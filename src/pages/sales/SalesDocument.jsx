import {totals,money,decimal} from './pricing';
import {invoiceNo,terms,days,cents} from './invoiceMath';
import {number} from './EstimateEditor';
import './estimate.css';

export const date=value=>value?new Date(value+'T00:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):'—';
export function Document({row,invoice=false}){
  const {company:c,billing:b,document:d}=row;
  const summary=totals(d);
  const address=suffix=>['attention','street','street2','city','state','zip','country'].map(k=>b['bill_'+k+suffix]).filter(Boolean).join(', ');
  const bank=[['Bank',c.bank],['Account name',c.beneficiary],['Account no.',c.account],['IBAN',c.iban],['SWIFT',c.swift]].filter(([,value])=>value);
  return <article className="estimate-paper">
    <header>
      <div>{c.logo&&<img alt="Company logo" src={c.logo}/>}<strong>{c.name}</strong>
        <p>{c.address}</p><p>{[c.phone,c.email].filter(Boolean).join(' · ')}</p>{c.trn&&<p>TRN {c.trn}</p>}</div>
      <div><h2>{invoice?(c.trn?'Tax invoice':'Invoice'):'Estimate'}</h2>
        <strong>{invoice?invoiceNo(row.number):number(row.number)}</strong>
        {invoice&&<><p>Balance due</p><strong>{money(d.currency,row.balance)}</strong></>}{(invoice?!row.sent:row.status==='DRAFT')&&<p>Draft</p>}</div>
    </header>
    <section>
      <div><h3>{invoice?'Bill to':'Prepared for'}</h3><strong>{b.name}</strong>{b.company!==b.name&&<p>{b.company}</p>}
        {b.arabic&&<p dir="rtl">{b.arabic}</p>}<p>{address('')}</p>{address('_ar')&&<p dir="rtl">{address('_ar')}</p>}
        {b.tin&&<p>TIN {b.tin}</p>}<p>{b.email}</p></div>
      <div><p>Issued {date(d.date)}</p>{invoice&&<><p>Due {date(row.due)}</p><p>{terms(d.date,row.due)==='Custom'?'Net '+days(d.date,row.due):terms(d.date,row.due)}</p>
        {row.mode&&<p>{row.mode}</p>}{row.estimate&&<p>From {number(row.estimate)}</p>}</>}{!invoice&&d.expiry&&<p>Valid until {date(d.expiry)}</p>}
        {d.reference&&<p>{invoice?'Order':'Ref.'} {d.reference}</p>}<p>{d.salesperson}</p><p>{d.project}</p></div>
    </section>
    {d.subject&&<strong>{d.subject}</strong>}
    <table><thead><tr>{['Product & description','Qty','Rate','Disc.','Tax','Amount'].map(t=><th key={t}>{t}</th>)}</tr></thead>
      <tbody>{d.lines.map((l,i)=><tr key={i}>
        <td><strong>{l.product}</strong><p>{l.description}</p></td><td>{l.quantity}</td><td>{Number(l.rate).toFixed(2)}</td>
        <td>{l.discount}%</td><td>{summary.lines[i].vat}<p>{l.tax}%</p></td><td>{summary.lines[i].amount}</td>
      </tr>)}</tbody></table>
    <div className="estimate-sum"><p>Subtotal <span>{summary.subtotal}</span></p>
      <p>Tax <span>{summary.tax}</span></p><p>Total <span>{money(d.currency,row.amount)}</span></p>
      {invoice&&<><p>Paid <span>{money(d.currency,decimal(cents(row.amount)-cents(row.balance)))}</span></p>
        <p>Balance due <span>{money(d.currency,row.balance)}</span></p></>}</div>
    <h3>Tax summary · {d.inclusive?'Inclusive':'Exclusive'} · {d.currency}</h3>
    <table><thead><tr><th>Rate</th><th>Taxable amount</th><th>Tax</th></tr></thead>
      <tbody>{summary.groups.map(g=><tr key={g.rate}><td>{g.rate}%</td><td>{g.base}</td><td>{g.vat}</td></tr>)}</tbody></table>
    {bank.length>0&&<div className="estimate-bank"><h3>Payment details · {c.currency}</h3>
      {bank.map(([key,v])=><p key={key}>{key} · {v}</p>)}</div>}
    {d.notes&&<><h3>Notes</h3><p>{d.notes}</p></>}
    {d.terms&&<><h3>Terms and conditions</h3><p>{d.terms}</p></>}
  </article>;
}
