export const gstToday=(now=new Date())=>new Date(now.getTime()+4*3600000).toISOString().slice(0,10);
export const durationLabel=seconds=>{if(seconds==null||!Number.isFinite(seconds)||seconds<0)return '—';const s=Math.round(seconds),h=Math.floor(s/3600),m=Math.floor((s%3600)/60),r=s%60;return h?`${h}h ${m}m`:m?`${m}m ${r}s`:`${r}s`;};
export const followupRate=m=>m?.trackableInbound>0?`${Math.round(m.followedUp/m.trackableInbound*100)}%`:'—';
export const ownCallFollowup=(user,item)=>!!user?.id&&!!user?.extension&&user.id===item?.recipientUserId&&String(user.extension)===String(item.agentExtension);
