import { CompactEncrypt, importSPKI } from 'jose';

export async function encryptLogin({username,password},{publicKey,nonce}) {
  if (!globalThis.crypto?.subtle || !publicKey || !nonce) {
    throw new Error('Secure sign-in requires HTTPS and a valid login challenge.');
  }
  const pem = `-----BEGIN PUBLIC KEY-----\n${publicKey}\n-----END PUBLIC KEY-----`;
  const key = await importSPKI(pem,'RSA-OAEP-256');
  const bytes = new TextEncoder().encode(JSON.stringify({username,password}));
  try {
    const encryptedPayload = await new CompactEncrypt(bytes)
      .setProtectedHeader({alg:'RSA-OAEP-256',enc:'A256GCM',kid:nonce})
      .encrypt(key);
    return {encryptedPayload};
  } finally {
    bytes.fill(0);
  }
}
