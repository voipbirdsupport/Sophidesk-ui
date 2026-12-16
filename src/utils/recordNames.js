// Operational labels come from the already authorized record, not admin directories.
const cleanName=value=>typeof value==='string'?value.trim():'';
export function departmentLabel(record){return cleanName(record?.departmentName)||(record?.departmentId?'Unknown department':'—');}
export function assigneeLabel(record){return record?.assignedUserId?(cleanName(record.assignedUserName)||'Unknown user'):'SYSTEM';}
export function opportunityOwnerLabel(record){return record?.ownerId?(cleanName(record.ownerName)||'Unknown user'):'SYSTEM';}
