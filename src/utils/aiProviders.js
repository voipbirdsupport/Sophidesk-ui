
export const aiLabels={OPENAI:'OpenAI · GPT',XAI:'xAI · Grok',GEMINI:'Google · Gemini'};
export const aiOptions=Object.entries(aiLabels).map(([value,label])=>({value,label}));
export const aiPath='/integrations/ai';

export async function protectKey(publicKey,provider,revision,enabled,secret){
  const {CompactEncrypt,importSPKI}=await import('jose');
  const pem='-----BEGIN PUBLIC KEY-----\n'+publicKey+'\n-----END PUBLIC KEY-----';
  const key=await importSPKI(pem,'RSA-OAEP-256');
  const payload=new TextEncoder().encode([provider,revision||'',enabled,secret].join('|'));
  return new CompactEncrypt(payload).setProtectedHeader({alg:'RSA-OAEP-256',enc:'A256GCM'}).encrypt(key);
}
