export const label = v => v == null || v === '' ? '—' : String(v).replaceAll('_',' ').toLowerCase().replace(/\b\w/g,c=>c.toUpperCase());
export const dateTime = value => {if(!value)return '—';const d=new Date(value);return Number.isNaN(d.getTime())?'—':new Intl.DateTimeFormat('en-AE',{timeZone:'Asia/Dubai',dateStyle:'medium',timeStyle:'short'}).format(d);};
const calendarDateFormat = new Intl.DateTimeFormat('en-AE',{timeZone:'UTC',dateStyle:'medium'});
export const calendarDate = value => {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}(?:$|T)/.test(value)) return '—';
    const date = new Date(value.slice(0,10)+'T00:00:00Z');
    return Number.isNaN(date.getTime())?'—':calendarDateFormat.format(date);
};
export const dubaiInput = value => {if(!value)return '';const d=new Date(value);return Number.isNaN(d.getTime())?'':new Date(d.getTime()+4*3600000).toISOString().slice(0,16);};
export const utcInstant = value => value ? new Date(`${value}:00+04:00`).toISOString() : null;
export const initials = value => String(value||'User').split(/\s+/).slice(0,2).map(x=>x[0]?.toUpperCase()).join('');
export const shortId = value => value ? String(value).slice(0,8).toUpperCase() : '—';
export const CH=['CALL','WHATSAPP','EMAIL','SOCIALMEDIA'];
export const PRIORITIES=['URGENT','HIGH','NORMAL','LOW'];
export const STATUSES=['OPEN','IN_PROGRESS','RESOLVED','CLOSED'];
export const TASK_STATUSES=['OPEN','IN_PROGRESS','COMPLETED','CANCELLED'];
export const STAGES=['OPEN','IN_PROGRESS','QUALIFIED','WON','LOST'];
export const activeTicket = t => ['OPEN','IN_PROGRESS'].includes(t?.status);
export const newId = () => {
    if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
    if (!globalThis.crypto?.getRandomValues) throw new Error('Secure random identifiers are unavailable in this browser.');
    const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
    return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-');
};
export const clean = v => v?.trim() || null;
