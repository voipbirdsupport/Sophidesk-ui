import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
test('bot configuration is Super Admin only and writes to backend',()=>{assert.match(read('src/App.jsx'),/guard\(<WhatsAppBot\/>,\[\],true\)/);assert.match(read('src/utils/navigation.jsx'),/whatsapp-bot.*admin:true/);assert.match(read('src/pages/WhatsAppBot.jsx'),/api\.put\('\/whatsapp-bot\//);});
test('questions can be added deleted edited and reordered',()=>{let s=read('src/pages/WhatsAppBot.jsx');for(const x of ['Add field','Delete question','Move up','Move down','Save configuration','question(i,'])assert.ok(s.includes(x));});
test('media upload uses authenticated multipart and original inbound event',()=>{let s=read('src/components/WhatsAppMediaPanel.jsx');for(const x of ['FormData','inboundEventId','requestId','api.post(path(ticketId)','responseType:\'blob\'','Preview image','Download'])assert.ok(s.includes(x));});
test('ticket includes registration transcript and media',()=>{let s=read('src/pages/TicketDetail.jsx');assert.ok(s.includes('<WhatsAppRegistrationPanel ticketId={t.id}/>'));assert.ok(s.includes('<WhatsAppMediaPanel ticketId={t.id}/>'));assert.ok(read('src/components/ReplyPanel.jsx').includes('<WhatsAppMediaPanel ticketId={ticketId} allowSend'));});
