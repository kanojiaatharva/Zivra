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

if (!apiKey) {
  console.error('Missing CIRCLE_API_KEY in env (services/.env).');
  process.exit(1);
}
if (!entitySecretHex || !/^[0-9a-fA-F]{64}$/.test(entitySecretHex)) {
  console.error(
    'Missing/invalid CIRCLE_ENTITY_SECRET in env. It must be the 32-byte (64 hex chars) entity secret you saved after registering in Circle Console.'
  );
  process.exit(1);
}

const baseUrl = process.env.CIRCLE_BASE_URL || 'https://api.circle.com';
const blockchain = process.env.TEST_PAYER_BLOCKCHAIN || 'ARC-TESTNET';
const walletSetName = process.env.TEST_PAYER_WALLET_SET_NAME || 'merchant-studio-test-payer';
const walletRefId = process.env.TEST_PAYER_WALLET_REF_ID || 'merchant-studio-test-payer';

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
  // IMPORTANT: ciphertext must be unique per request. We do OAEP each time; OAEP is randomized so ciphertext changes.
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

type CreateWalletSetResponse = { data?: { walletSet?: { id: string; name: string } } };
type CreateWalletResponse = {
  data?: {
    wallets?: Array<{ id: string; address: string; blockchain: string; walletSetId: string; state: string }>;
  };
};

async function main() {
  const publicKeyPem = await getEntityPublicKeyPem();

  // 1) Create Wallet Set
  const walletSetResp = await circleRequest<CreateWalletSetResponse>('POST', '/v1/w3s/developer/walletSets', {
    idempotencyKey: crypto.randomUUID(),
    name: walletSetName,
    entitySecretCiphertext: encryptEntitySecretToCiphertextBase64(publicKeyPem),
  });
  const walletSetId = walletSetResp?.data?.walletSet?.id;
  if (!walletSetId) throw new Error('Circle did not return walletSet.id');

  // 2) Create Wallet (1) on Arc Testnet
  const walletResp = await circleRequest<CreateWalletResponse>('POST', '/v1/w3s/developer/wallets', {
    idempotencyKey: crypto.randomUUID(),
    blockchains: [blockchain],
    walletSetId,
    count: 1,
    accountType: 'EOA',
    entitySecretCiphertext: encryptEntitySecretToCiphertextBase64(publicKeyPem),
    metadata: [{ name: walletRefId, refId: walletRefId }],
  });

  const wallet = walletResp?.data?.wallets?.[0];
  if (!wallet?.id || !wallet?.address) throw new Error('Circle did not return wallet id/address');

  // 3) Faucet (best effort)
  try {
    await circleRequest<any>('POST', '/v1/faucet/drips', {
      address: wallet.address,
      blockchain,
      usdc: true,
    });
  } catch {
    // ignore; we already print wallet address so user can fund via UI
  }

  console.log('\n=== Created Test Payer (Developer-Controlled) ===');
  console.log(`Wallet Set Name: ${walletSetName}`);
  console.log(`Wallet Set ID:   ${walletSetId}`);
  console.log(`Blockchain:      ${wallet.blockchain}`);
  console.log(`Wallet ID:       ${wallet.id}`);
  console.log(`Address:         ${wallet.address}`);
  console.log('\n=== Add these to services/.env (NO secrets) ===');
  console.log(`TEST_PAYER_WALLET_SET_ID=${walletSetId}`);
  console.log(`TEST_PAYER_WALLET_ID=${wallet.id}`);
  console.log(`TEST_PAYER_WALLET_ADDRESS=${wallet.address}`);
  console.log(`TEST_PAYER_BLOCKCHAIN=${wallet.blockchain}`);
  console.log('\nIf USDC did not appear yet, open Circle faucet UI or call /v1/faucet/drips for the address above.');
}

main().catch((e) => {
  console.error('Unexpected error:', e);
  process.exit(1);
});

