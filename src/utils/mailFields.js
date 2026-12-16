export const MAIL_PROVIDERS=[
 {value:'GMAIL',label:'Gmail / Google Workspace'},
 {value:'MICROSOFT_365',label:'Microsoft 365 / Office 365'},
 {value:'OUTLOOK_COM',label:'Outlook.com / Hotmail'},
 {value:'CUSTOM',label:'Custom SMTP / IMAP'}
];
const authNames={PASSWORD:'Email username & password',APP_PASSWORD:'Google app password',OAUTH2_CLIENT_CREDENTIALS:'Azure Entra ID application (client credentials)',OAUTH2_REFRESH_TOKEN:'Delegated OAuth2 (refresh token)',GRAPH_OAUTH2:'Microsoft Graph - Connect with Microsoft'};
const modes={CUSTOM:['PASSWORD'],GMAIL:['APP_PASSWORD','OAUTH2_REFRESH_TOKEN'],MICROSOFT_365:['GRAPH_OAUTH2','OAUTH2_CLIENT_CREDENTIALS','OAUTH2_REFRESH_TOKEN'],OUTLOOK_COM:['GRAPH_OAUTH2','OAUTH2_REFRESH_TOKEN']};
const presets={GMAIL:{smtpHost:'smtp.gmail.com',imapHost:'imap.gmail.com'},MICROSOFT_365:{smtpHost:'smtp.office365.com',imapHost:'outlook.office365.com'},OUTLOOK_COM:{smtpHost:'smtp-mail.outlook.com',imapHost:'outlook.office365.com'}};
const transportDefaults={smtpPort:'587',smtpTlsMode:'STARTTLS',imapPort:'993',imapTlsMode:'TLS'};
const t=(key,label,hint,extra={})=>({key,label,hint,...extra});
const s=(key,label,options,hint)=>({key,label,options,hint,required:true});
export const mailDefaults=()=>({mailProvider:'CUSTOM',mailAuthMode:'PASSWORD',...transportDefaults,folder:'INBOX',initialImport:'NEW_ONLY'});
export const mailMode=v=>v?.mailAuthMode||'PASSWORD';
export const mailProvider=v=>v?.mailProvider||'CUSTOM';
export const mailAuthLabel=v=>authNames[mailMode(v)]||mailMode(v);
export const mailProviderLabel=v=>MAIL_PROVIDERS.find(x=>x.value===mailProvider(v))?.label||mailProvider(v);
export const isGraphMail=v=>mailMode(v)==='GRAPH_OAUTH2';
export const isMailOAuth=v=>isGraphMail(v)||mailMode(v).startsWith('OAUTH2_');
export function mailSecretKeys(v){return isGraphMail(v)||mailMode(v)==='OAUTH2_CLIENT_CREDENTIALS'?['clientSecret']:mailMode(v)==='OAUTH2_REFRESH_TOKEN'?['clientSecret','refreshToken']:['password','smtpPassword','imapPassword'];}
export function mailFields(v){
 const p=mailProvider(v),oauth=isMailOAuth(v),fixed=p!=='CUSTOM',graph=isGraphMail(v);
 const fields=[s('mailProvider','Email provider',MAIL_PROVIDERS),s('mailAuthMode','Authentication method',(modes[p]||[]).map(value=>({value,label:authNames[value]}))),t('mailbox','Mailbox email','Email address used to receive and reply.',{required:true,type:'email'}),t('username','Login username',oauth?'OAuth username must be the mailbox email address.':'Defaults to the mailbox address; adjust for custom servers.',{required:true,readOnly:oauth})];
 if(oauth){if(p!=='GMAIL')fields.push(t('tenantId','Azure / Entra tenant ID',p==='OUTLOOK_COM'?'Use consumers or common.':'Directory (tenant) UUID for application OAuth2; delegated mode also supports common or organizations.',{required:true}));fields.push(t('clientId',p==='GMAIL'?'Google OAuth client ID':'Azure application (client) ID','Use the registered confidential client ID.',{required:true}));}
 if(graph){fields.push(s('initialImport','Initial mailbox import',[{value:'NEW_ONLY',label:'New messages only'},{value:'ALL',label:'Import existing Inbox'}],'New only starts at the first enabled sync; choose it when migrating an existing IMAP mailbox.'));return fields;}
 fields.push(t('smtpHost','SMTP host',undefined,{required:true,readOnly:fixed}),t('smtpPort','SMTP port','587 for STARTTLS or 465 for TLS.',{required:true}),s('smtpTlsMode','SMTP security',['STARTTLS','TLS']),t('imapHost','IMAP host',undefined,{required:true,readOnly:fixed}),t('imapPort','IMAP port','993 for TLS or 143 for STARTTLS.',{required:true}),s('imapTlsMode','IMAP security',['TLS','STARTTLS']),t('folder','IMAP folder','Defaults to INBOX.'),s('initialImport','Initial mailbox import',[{value:'NEW_ONLY',label:'New messages only'},{value:'ALL',label:'Import existing mailbox'}],'Initial import is applied once per mailbox UID cursor.'));
 return fields;
}
export function changeMailSetting(values,key,value){
 let next={...values,[key]:value};
 if(key==='mailProvider'){
  next={...next,...transportDefaults,mailAuthMode:(modes[value]||['PASSWORD'])[0],smtpHost:'',imapHost:'',...presets[value]};
  delete next.clientId;delete next.tenantId;
  if(value==='OUTLOOK_COM')next.tenantId='consumers';
 }
 if(key==='mailAuthMode'){
  if(!isMailOAuth(next)){delete next.tenantId;delete next.clientId;}
  else if(mailProvider(next)==='OUTLOOK_COM')next.tenantId='consumers';
  if(isGraphMail(next)){next.folder='INBOX';next.initialImport='NEW_ONLY';}
  else next={...transportDefaults,...presets[mailProvider(next)],...next};
 }
 if(key==='mailbox'&&(isMailOAuth(next)||!values.username||values.username===values.mailbox))next.username=value;
 if(isMailOAuth(next)&&next.mailbox)next.username=next.mailbox;
 if(key==='smtpTlsMode')next.smtpPort=value==='TLS'?'465':'587';
 if(key==='imapTlsMode')next.imapPort=value==='TLS'?'993':'143';
 if(isGraphMail(next))for(const k of ['smtpHost','smtpPort','smtpTlsMode','imapHost','imapPort','imapTlsMode','folder'])delete next[k];
 return next;
}
export function mailIdentityChanged(a,b){return mailProvider(a)!==mailProvider(b)||mailMode(a)!==mailMode(b)||['mailbox','username','smtpHost','smtpPort','smtpTlsMode','imapHost','imapPort','imapTlsMode','tenantId','clientId'].some(k=>(a?.[k]||'')!==(b?.[k]||''));}
export function mailHint(v){
 if(isGraphMail(v))return 'Use Microsoft Graph over HTTPS. Add the Web redirect URI shown in Setup to your Entra app; grant delegated Mail.Read, Mail.Send, User.Read and offline_access. Save disabled, then choose Connect with Microsoft. No Exchange PowerShell, IMAP or SMTP required.';
 if(mailMode(v)==='OAUTH2_CLIENT_CREDENTIALS')return 'Grant IMAP.AccessAsApp and SMTP.SendAsApp in Exchange Online, grant admin consent, register its service principal and assign mailbox access/Send As. No mailbox password is required.';
 if(mailMode(v)==='OAUTH2_REFRESH_TOKEN')return 'Enter a refresh token already issued to this OAuth client with both mail permissions and offline access. Sophidesk renews access tokens automatically. Interactive provider sign-in is not included.';
 if(mailMode(v)==='APP_PASSWORD')return 'Use a Google app password (2-Step Verification required; only where your account policy permits). Do not enter your normal Google account password.';
 return 'Use the password permitted by your custom mail server. TLS is mandatory. The shared password may be overridden by separate SMTP and IMAP passwords.';
}
