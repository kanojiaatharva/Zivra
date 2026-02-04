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
const blockchain = process.env.TEST_PAYER_BLOCKCHAIN || 'ARC-TESTNET';
const defaultAddress = process.env.TEST_PAYER_WALLET_ADDRESS;

if (!apiKey) {
  console.error('Missing CIRCLE_API_KEY in env (services/.env).');
  process.exit(1);
}

const target = Number(process.argv[2] || process.env.TARGET_USDC || '200');
const address = String(process.argv[3] || process.env.DRIP_ADDRESS || defaultAddress || '').trim();
if (!address || !address.startsWith('0x')) {
  console.error('Missing address. Provide DRIP_ADDRESS env or argv[3], or set TEST_PAYER_WALLET_ADDRESS in services/.env.');
  process.exit(1);
}
const maxAttempts = Number(process.env.MAX_ATTEMPTS || '25');
const delayMs = Number(process.env.DELAY_MS || '1500');
const apiBase = process.env.LOCAL_API_BASE_URL || 'http://localhost:3002';

async function sleep(ms: number) {
  await new Promise((r) => setTimeout(r, ms));
}

async function circleFaucetDripOnce() {
  const res = await fetch('https://api.circle.com/v1/faucet/drips', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ address, blockchain, usdc: true }),
  });
  const text = await res.text();
  if (!res.ok) {
    const retryAfter = res.headers.get('retry-after');
    throw new Error(`Faucet drip failed (${res.status})${retryAfter ? ` retry-after=${retryAfter}` : ''}: ${text}`);
  }
  return text;
}

async function getBalance(): Promise<number> {
  const res = await fetch(`${apiBase}/api/web3-lab/test-payer/balance`);
  const text = await res.text();
  if (!res.ok) throw new Error(`Balance check failed (${res.status}): ${text}`);
  const json = text ? JSON.parse(text) : {};
  const amount = Number(json?.usdc?.amount ?? NaN);
  return Number.isFinite(amount) ? amount : 0;
}

async function main() {
  console.log(`Target: ${target} USDC-TESTNET`);
  console.log(`Address: ${address}`);
  console.log(`Blockchain: ${blockchain}`);

  let bal = await getBalance();
  console.log(`Current balance: ${bal}`);

  for (let i = 1; i <= maxAttempts && bal < target; i += 1) {
    console.log(`\nDrip attempt ${i}/${maxAttempts}...`);
    try {
      await circleFaucetDripOnce();
      console.log('Drip requested.');
    } catch (e) {
      console.error(e instanceof Error ? e.message : String(e));
      break;
    }

    await sleep(delayMs);
    bal = await getBalance();
    console.log(`Balance now: ${bal}`);
  }

  console.log(`\nFinal balance: ${bal}`);
  if (bal < target) {
    console.log(`Note: faucet likely has a limit/cooldown; couldn't reach target ${target}.`);
  }
}

main().catch((e) => {
  console.error('Unexpected error:', e);
  process.exit(1);
});

