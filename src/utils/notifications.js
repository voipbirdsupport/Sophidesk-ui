// The server is authoritative. Never render another logged-in user's notifications.
export const ownAssignmentNotifications=(user,items)=>user?.id&&Array.isArray(items)?items.filter(item=>item.recipientUserId===user.id):[];
export const unreadBadge=count=>Number.isSafeInteger(count)&&count>0?(count>99?'99+':String(count)):'';
