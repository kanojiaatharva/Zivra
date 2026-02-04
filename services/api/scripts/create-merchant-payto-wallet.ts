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
const entitySecretHex = process.env.CIRCLE_ENTITY_SECRET;
const baseUrl = process.env.CIRCLE_BASE_URL || 'https://api.circle.com';
const blockchain = (process.env.TEST_PAYER_BLOCKCHAIN || 'ARC-TESTNET').trim() || 'ARC-TESTNET';
const walletSetId = (process.env.TEST_PAYER_WALLET_SET_ID || '').trim();
const refId = process.env.MERCHANT_PAYTO_REF_ID || 'merchant-studio-payto';

if (!apiKey) {
  console.error('Missing CIRCLE_API_KEY in env (services/.env).');
  process.exit(1);
}
if (!walletSetId) {
  console.error('Missing TEST_PAYER_WALLET_SET_ID in env (services/.env). Run setup-test-payer-wallet.ts first.');
  process.exit(1);
}
if (!entitySecretHex || !/^[0-9a-fA-F]{64}$/.test(entitySecretHex)) {
  console.error('Missing/invalid CIRCLE_ENTITY_SECRET in env (expected 64 hex chars).');
  process.exit(1);
}

type PublicKeyResponse = { data?: { publicKey?: string } };

async function circleRequest<T>(method: 'GET' | 'POST', apiPath: string, body?: unknown): Promise<T> {
  const res = await fetch(`${baseUrl}${apiPath}`, {
    method,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      Accept: 'application/json',
      ...(method === 'GET' ? {} : { 'Content-Type': 'application/json' }),
    },
    body: method === 'GET' ? undefined : JSON.stringify(body ?? {}),
  });

  const text = await res.text();
  const json = text ? (JSON.parse(text) as any) : {};
  if (!res.ok) {
    const message = json?.error?.message || json?.message || `Circle ${method} ${apiPath} failed (${res.status})`;
    console.error(message);
    console.error('Response:', text);
    process.exit(1);
  }
  return json as T;
}

async function getEntityPublicKeyPem() {
  const json = await circleRequest<PublicKeyResponse>('GET', '/v1/w3s/config/entity/publicKey');
  const pem = json?.data?.publicKey;
  if (!pem) throw new Error('Missing data.publicKey from Circle');
  return pem;
}

function encryptEntitySecretToCiphertextBase64(publicKeyPem: string) {
  // OAEP is randomized => ciphertext unique per request.
  const encrypted = crypto.publicEncrypt(
    {
      key: publicKeyPem,
      padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
      oaepHash: 'sha256',
    },
    Buffer.from(entitySecretHex!, 'hex')
  );
  return encrypted.toString('base64');
}

type CreateWalletResponse = {
  data?: {
    wallets?: Array<{ id: string; address: string; blockchain: string; walletSetId: string; state: string }>;
  };
};

async function main() {
  const publicKeyPem = await getEntityPublicKeyPem();
  const entitySecretCiphertext = encryptEntitySecretToCiphertextBase64(publicKeyPem);

  const walletResp = await circleRequest<CreateWalletResponse>('POST', '/v1/w3s/developer/wallets', {
    idempotencyKey: crypto.randomUUID(),
    blockchains: [blockchain],
    walletSetId,
    count: 1,
    accountType: 'EOA',
    entitySecretCiphertext,
    metadata: [{ name: refId, refId }],
  });

  const wallet = walletResp?.data?.wallets?.[0];
  if (!wallet?.id || !wallet?.address) throw new Error('Circle did not return wallet id/address');

  console.log('\n=== Merchant PayTo Wallet (Receiver) ===');
  console.log(`Wallet Set ID: ${walletSetId}`);
  console.log(`Blockchain:    ${wallet.blockchain}`);
  console.log(`Wallet ID:     ${wallet.id}`);
  console.log(`Address:       ${wallet.address}`);
  console.log('\nSet this in services/.env:');
  console.log(`WEB3LAB_X402_PAYTO=${wallet.address}`);
}

main().catch((e) => {
  console.error('Unexpected error:', e);
  process.exit(1);
});

