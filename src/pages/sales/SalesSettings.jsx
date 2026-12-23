import {useState} from 'react';
import {Save,Upload} from 'lucide-react';
import {Button,Field,Textarea,PageHeader,QueryState,ErrorState} from '../../reusable/UI';
import {settings,saveSettings} from '../../services/sales';
import {useQuery} from '../../hooks/useQuery';
import {useMutation} from '../../hooks/useMutation';
import {Fields,Section,currencies} from './SalesUI';

async function readLogo(file){
  if(!['image/png','image/jpeg'].includes(file.type)||file.size>3000000) throw Error('Choose a PNG or JPEG under 3 MB.');
  const image=await createImageBitmap(file);
  const canvas=document.createElement('canvas');
  const scale=Math.min(1,640/image.width,320/image.height);
  canvas.width=Math.max(1,Math.round(image.width*scale));
  canvas.height=Math.max(1,Math.round(image.height*scale));
  canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
  image.close();
  const logo=canvas.toDataURL('image/png');
  if(logo.length>350000) throw Error('This logo is too detailed. Choose a smaller image.');
  return logo;
}
export default function SalesSettings(){
  const q=useQuery(settings,'sales-settings');
  return <QueryState query={q}>{q.data&&<SettingsForm key={q.data.version} record={q.data} reload={q.reload}/>}</QueryState>;
}
function SettingsForm({record,reload}){
  const [profile,update]=useState({currency:'AED',...record.profile});
  const save=useMutation(),upload=useMutation();
  const set=(key,value)=>update(prev=>({...prev,[key]:value}));
  const props={value:profile,set};
  return <form className="mx-auto max-w-5xl space-y-4" onSubmit={e=>{
    e.preventDefault();
    if(!upload.busy)save.run(()=>saveSettings(record.version,profile),reload,'Sales settings saved');
  }}>
    <PageHeader eyebrow="Sales" title="Sales settings" description="These details appear on new estimates, direct invoices and drafts you save again.">
      <Button type="submit" busy={save.busy} disabled={upload.busy} icon={Save}>Save settings</Button>
    </PageHeader>
    {save.error&&<ErrorState error={save.error}/>}
    <fieldset disabled={save.busy} className="space-y-4">
      <Section title="Company identity">
        <div className="flex flex-wrap items-center gap-4">
          {profile.logo&&<img alt="Company logo" src={profile.logo} className="h-16 max-w-48 rounded-lg border bg-white p-2 object-contain"/>}
          <label className="flex flex-wrap items-center gap-2 text-sm font-medium"><Upload size={17}/> Company logo
            <input type="file" accept="image/png,image/jpeg" className="max-w-full text-xs" disabled={upload.busy} onChange={e=>{
              const file=e.target.files[0];
              if(file)upload.run(()=>readLogo(file),value=>set('logo',value));
              e.target.value='';
            }}/>
          </label>
          {profile.logo&&<Button variant="secondary" onClick={()=>set('logo','')}>Remove logo</Button>}
        </div>
        {upload.error&&<ErrorState error={upload.error}/>}
        <Fields {...props} fields={[[ 'name','Company name','text',{required:true}],['trn','Tax registration number','text',{maxLength:60}],['phone','Phone','tel',{maxLength:50}],['email','Email','email'],['address','Registered address','area',{maxLength:800}]]}/>
      </Section>
      <Section title="Bank details for estimates and invoices">
        <Fields {...props} fields={[[ 'bank','Bank name','text',{maxLength:150}],['beneficiary','Account name'],['account','Account number','text',{maxLength:80}],['iban','IBAN','text',{maxLength:50}],['swift','SWIFT / BIC','text',{maxLength:30}],['currency','Bank currency',currencies]]}/>
        <p className="text-xs text-slate-500">These payment details are visible to people who can read sales documents and to recipients of exported documents.</p>
      </Section>
      <Section title="Document defaults"><Field label="Terms and conditions"><Textarea rows={4} maxLength={3000} value={profile.terms||''} onChange={e=>set('terms',e.target.value)}/></Field></Section>
    </fieldset>
  </form>;
}
