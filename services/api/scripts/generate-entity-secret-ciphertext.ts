import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';

// Matches services/api/src/index.ts env-loading behavior.
const envCandidates = [
  path.join(process.cwd(), '.env'),
  path.join(process.cwd(), '../.env'),
  path.join(process.cwd(), '../../.env'),
];
for (const p of envCandidates) {
  if (fs.existsSync(p)) {
    dotenv.config({ path: p });
    break;
  }
}

const apiKey = process.env.CIRCLE_API_KEY;
if (!apiKey) {
  console.error('Missing CIRCLE_API_KEY in env. Put it in services/.env (or services/api/.env) then rerun.');
  process.exit(1);
}

const baseUrl = process.env.CIRCLE_BASE_URL || 'https://api.circle.com';

type PublicKeyResponse = { data?: { publicKey?: string } };

async function main() {
  // 32-byte entity secret (hex)
  const entitySecretHex = crypto.randomBytes(32).toString('hex');

  // Fetch Circle entity public key (PEM)
  const res = await fetch(`${baseUrl}/v1/w3s/config/entity/publicKey`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      Accept: 'application/json',
    },
  });

  const text = await res.text();
  if (!res.ok) {
    console.error(`Failed to fetch entity public key (${res.status}). Response:`);
    console.error(text);
    process.exit(1);
  }

  const json = (text ? (JSON.parse(text) as PublicKeyResponse) : {}) as PublicKeyResponse;
  const publicKeyPem = json?.data?.publicKey;
  if (!publicKeyPem) {
    console.error('Circle response did not include data.publicKey. Full response:');
    console.error(text);
    process.exit(1);
  }

  // Encrypt entity secret using RSA-OAEP + SHA-256, then Base64 encode.
  const encrypted = crypto.publicEncrypt(
    {
      key: publicKeyPem,
      padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
      oaepHash: 'sha256',
    },
    Buffer.from(entitySecretHex, 'hex')
  );
  const entitySecretCiphertext = encrypted.toString('base64');

  console.log('\n=== Circle Entity Secret (SAVE THIS SECURELY; DO NOT SHARE) ===');
  console.log(entitySecretHex);
  console.log('\n=== Entity Secret Ciphertext (PASTE THIS INTO CIRCLE CONSOLE) ===');
  console.log(entitySecretCiphertext);
  console.log('\nNext: Circle Console → Wallets → Developer-Controlled → Entity Secret → paste ciphertext → Register.');
  console.log('After registration, DOWNLOAD/SAVE the recovery file that Circle provides.');
}

main().catch((e) => {
  console.error('Unexpected error:', e);
  process.exit(1);
});

