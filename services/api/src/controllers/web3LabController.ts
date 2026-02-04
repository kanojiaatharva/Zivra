import type { Request, Response } from 'express';
import { ArcRpcService } from '../services/arcRpcService';
import { CircleWalletsService } from '../services/circleWalletsService';
import { PaymentService } from '../services/paymentService';

function reqString(x: unknown): string | null {
  return typeof x === 'string' && x.trim() ? x.trim() : null;
}

function errStatus(e: unknown): number | null {
  const s = (e as any)?.status;
  return typeof s === 'number' ? s : null;
}

function getUserToken(req: Request): string | null {
  const header = req.get('x-user-token');
  if (header && header.trim()) return header.trim();
  const body = (req.body ?? {}) as any;
  return reqString(body.userToken);
}

// Very small in-memory cooldown to avoid hammering Circle faucet during demos.
// (Circle may still rate limit independently; we just prevent accidental rapid repeat clicks.)
const faucetLastDripByAddress = new Map<string, number>();

export class Web3LabController {
  // Cache USDC tokenId lookups for test payer to avoid extra Circle calls.
  private static testPayerUsdcTokenId: string | null = null;
  private static testPayerUsdcDecimals: number | null = null;

  static async arcHealth(req: Request, res: Response) {
    try {
      const health = await ArcRpcService.health();
      res.json({
        rpcUrl: ArcRpcService.rpcUrl(),
        explorerBase: ArcRpcService.explorerBase(),
        chainIdHex: health.chainIdHex,
        blockNumberHex: health.blockNumberHex,
      });
    } catch (e) {
      res.status(500).json({ error: e instanceof Error ? e.message : 'Arc RPC error' });
    }
  }

  static async arcVerifyTx(req: Request, res: Response) {
    const txHash = reqString(req.params.txHash);
    if (!txHash) {
      res.status(400).json({ error: 'txHash is required' });
      return;
    }
    try {
      const receipt = await ArcRpcService.getReceipt(txHash);
      const tx = await ArcRpcService.getTx(txHash);
      res.json({
        txHash,
        explorerUrl: ArcRpcService.explorerTxUrl(txHash),
        receipt,
        tx,
        confirmed: !!receipt && receipt.status !== undefined,
        status: receipt?.status,
        blockNumber: receipt?.blockNumber,
      });
    } catch (e) {
      res.status(500).json({ error: e instanceof Error ? e.message : 'Verify error' });
    }
  }

  static async circleListWallets(req: Request, res: Response) {
    const userToken = getUserToken(req);
    if (!userToken) {
      res.status(400).json({ error: 'X-User-Token header (or userToken body) required' });
      return;
    }
    const blockchain = reqString(req.query.blockchain);
    try {
      const data = await CircleWalletsService.listWallets(userToken, blockchain ?? undefined);
      res.json(data);
    } catch (e) {
      res.status(errStatus(e) ?? 500).json({ error: e instanceof Error ? e.message : 'Circle error' });
    }
  }

  static async circleCreateUser(req: Request, res: Response) {
    const userId = reqString((req.body ?? {})['userId']);
    if (!userId) {
      res.status(400).json({ error: 'userId is required' });
      return;
    }
    try {
      const data = await CircleWalletsService.createUser(userId);
      res.json(data);
    } catch (e) {
      res.status(errStatus(e) ?? 500).json({ error: e instanceof Error ? e.message : 'Circle error' });
    }
  }

  static async circleCreateUserToken(req: Request, res: Response) {
    const userId = reqString((req.body ?? {})['userId']);
    if (!userId) {
      res.status(400).json({ error: 'userId is required' });
      return;
    }
    try {
      const data = await CircleWalletsService.createUserToken(userId);
      res.json(data);
    } catch (e) {
      res.status(errStatus(e) ?? 500).json({ error: e instanceof Error ? e.message : 'Circle error' });
    }
  }

  static async circleDeviceTokenSocial(req: Request, res: Response) {
    const deviceId = reqString((req.body ?? {})['deviceId']);
    if (!deviceId) {
      res.status(400).json({ error: 'deviceId is required' });
      return;
    }
    try {
      const data = await CircleWalletsService.createDeviceTokenSocial(deviceId);
      res.json(data);
    } catch (e) {
      res.status(errStatus(e) ?? 500).json({ error: e instanceof Error ? e.message : 'Circle error' });
    }
  }

  static async circleDeviceTokenEmail(req: Request, res: Response) {
    const deviceId = reqString((req.body ?? {})['deviceId']);
    const email = reqString((req.body ?? {})['email']);
    if (!deviceId || !email) {
      res.status(400).json({ error: 'deviceId and email are required' });
      return;
    }
    try {
      const data = await CircleWalletsService.createDeviceTokenEmail(deviceId, email);
      res.json(data);
    } catch (e) {
      res.status(errStatus(e) ?? 500).json({ error: e instanceof Error ? e.message : 'Circle error' });
    }
  }

  static async circleCreateWalletChallenge(req: Request, res: Response) {
    const userToken = getUserToken(req);
    if (!userToken) {
      res.status(400).json({ error: 'X-User-Token header (or userToken body) required' });
      return;
    }
    const blockchain = reqString((req.body ?? {})['blockchain']) ?? 'ARC-TESTNET';
    const accountTypeRaw = reqString((req.body ?? {})['accountType']);
    const accountType = accountTypeRaw === 'SCA' ? 'SCA' : 'EOA';
    try {
      const data = await CircleWalletsService.createWalletChallenge(userToken, blockchain, accountType);
      res.json(data);
    } catch (e) {
      res.status(errStatus(e) ?? 500).json({ error: e instanceof Error ? e.message : 'Circle error' });
    }
  }

  static async circleUserInitialize(req: Request, res: Response) {
    const userToken = getUserToken(req);
    if (!userToken) {
      res.status(400).json({ error: 'X-User-Token header (or userToken body) required' });
      return;
    }
    const blockchain = reqString((req.body ?? {})['blockchain']) ?? 'ARC-TESTNET';
    const accountTypeRaw = reqString((req.body ?? {})['accountType']);
    const accountType = accountTypeRaw === 'SCA' ? 'SCA' : 'EOA';
    try {
      const data = await CircleWalletsService.createUserInitializeChallenge(userToken, [blockchain], accountType);
      res.json(data);
    } catch (e) {
      res.status(errStatus(e) ?? 500).json({ error: e instanceof Error ? e.message : 'Circle error' });
    }
  }

  static async circleWalletBalances(req: Request, res: Response) {
    const userToken = getUserToken(req);
    if (!userToken) {
      res.status(400).json({ error: 'X-User-Token header (or userToken body) required' });
      return;
    }
    const walletId = reqString(req.params.walletId);
    if (!walletId) {
      res.status(400).json({ error: 'walletId is required' });
      return;
    }
    try {
      const data = await CircleWalletsService.listWalletBalances(userToken, walletId);
      res.json(data);
    } catch (e) {
      res.status(errStatus(e) ?? 500).json({ error: e instanceof Error ? e.message : 'Circle error' });
    }
  }

  static async circleFaucetDrip(req: Request, res: Response) {
    const address = reqString((req.body ?? {})['address']);
    if (!address) {
      res.status(400).json({ error: 'address is required' });
      return;
    }
    const now = Date.now();
    const key = address.toLowerCase();
    const last = faucetLastDripByAddress.get(key) ?? 0;
    const cooldownMs = 45_000;
    const remaining = cooldownMs - (now - last);
    if (remaining > 0) {
      res
        .status(429)
        .set('Retry-After', String(Math.ceil(remaining / 1000)))
        .json({ error: `Faucet cooldown: try again in ${Math.ceil(remaining / 1000)}s` });
      return;
    }
    try {
      faucetLastDripByAddress.set(key, now);
      const data = await CircleWalletsService.faucetDrip(address);
      res.json(data);
    } catch (e) {
      res.status(errStatus(e) ?? 500).json({ error: e instanceof Error ? e.message : 'Faucet error' });
    }
  }

  static async circleCreateTransferChallenge(req: Request, res: Response) {
    const userToken = getUserToken(req);
    if (!userToken) {
      res.status(400).json({ error: 'X-User-Token header (or userToken body) required' });
      return;
    }
    const walletId = reqString((req.body ?? {})['walletId']);
    const destinationAddress = reqString((req.body ?? {})['destinationAddress']);
    const amount = reqString((req.body ?? {})['amount']);
    const tokenId = reqString((req.body ?? {})['tokenId']);
    const feeLevelRaw = reqString((req.body ?? {})['feeLevel']);
    const feeLevel = feeLevelRaw === 'LOW' || feeLevelRaw === 'HIGH' ? feeLevelRaw : 'MEDIUM';
    if (!walletId || !destinationAddress || !amount || !tokenId) {
      res.status(400).json({ error: 'walletId, destinationAddress, amount, tokenId required' });
      return;
    }
    try {
      const data = await CircleWalletsService.createTransferChallenge({
        userToken,
        walletId,
        destinationAddress,
        amount,
        tokenId,
        feeLevel,
      });
      res.json(data);
    } catch (e) {
      res.status(errStatus(e) ?? 500).json({ error: e instanceof Error ? e.message : 'Circle error' });
    }
  }

  static async circleListTransactions(req: Request, res: Response) {
    const userToken = getUserToken(req);
    if (!userToken) {
      res.status(400).json({ error: 'X-User-Token header (or userToken body) required' });
      return;
    }
    try {
      const data = await CircleWalletsService.listTransactions(userToken);
      res.json(data);
    } catch (e) {
      res.status(errStatus(e) ?? 500).json({ error: e instanceof Error ? e.message : 'Circle error' });
    }
  }

  static async testPayerPay(req: Request, res: Response) {
    // Sends a sponsored USDC payment on Arc testnet using Circle developer-controlled wallet.
    // Intended for "Test account" mode so users can test end-to-end without connecting a wallet.

    const blockchain = (process.env.TEST_PAYER_BLOCKCHAIN || 'ARC-TESTNET').trim() || 'ARC-TESTNET';
    const walletId = (process.env.TEST_PAYER_WALLET_ID || '').trim();
    const walletSetId = (process.env.TEST_PAYER_WALLET_SET_ID || '').trim();
    const walletAddress = (process.env.TEST_PAYER_WALLET_ADDRESS || '').trim();
    const payTo = (process.env.WEB3LAB_X402_PAYTO || '').trim();

    const amountRaw = reqString((req.body ?? {})['amount']);
    const destinationAddress = reqString((req.body ?? {})['destinationAddress']) ?? payTo;
    const refId = reqString((req.body ?? {})['refId']) ?? `ms_testpay_${Date.now()}`;

    if (!walletId || !walletSetId || !walletAddress) {
      res.status(500).json({ error: 'Missing TEST_PAYER_WALLET_* env vars. Run the setup script and fill services/.env.' });
      return;
    }
    if (!payTo) {
      res.status(500).json({ error: 'Missing WEB3LAB_X402_PAYTO env (merchant receiving address).' });
      return;
    }
    if (!destinationAddress) {
      res.status(400).json({ error: 'destinationAddress required (or set WEB3LAB_X402_PAYTO)' });
      return;
    }
    if (!amountRaw) {
      res.status(400).json({ error: 'amount is required' });
      return;
    }

    const amountNum = Number(amountRaw);
    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      res.status(400).json({ error: 'amount must be a positive number' });
      return;
    }
    if (amountNum > 25) {
      res.status(400).json({ error: 'amount too large for test payer (max 25 USDC)' });
      return;
    }

    try {
      // 1) Find USDC tokenId for Arc testnet for this wallet set (cached).
      let usdcTokenId = Web3LabController.testPayerUsdcTokenId;
      if (!usdcTokenId) {
        const balances = await CircleWalletsService.getDeveloperWalletsWithBalances({
          blockchain,
          address: walletAddress,
          walletSetId,
        });
        const wallets = Array.isArray(balances?.data?.wallets) ? balances.data.wallets : [];
        const w = wallets[0];
        const tokenBalances = Array.isArray(w?.tokenBalances) ? w.tokenBalances : [];
        const isUsdc = (b: any) => {
          const sym = String(b?.token?.symbol ?? '').toUpperCase();
          const name = String(b?.token?.name ?? '').toUpperCase();
          return sym.startsWith('USDC') || name.includes('USD COIN') || sym === 'USDC';
        };
        const usdc = tokenBalances.find(isUsdc) ?? null;
        const tokenId = usdc?.token?.id ?? null;
        if (!tokenId) {
          res.status(400).json({
            error:
              'USDC tokenId not found for test payer yet. Fund the test payer address with Arc testnet USDC (Circle faucet) and retry.',
            walletAddress,
          });
          return;
        }
        usdcTokenId = String(tokenId);
        Web3LabController.testPayerUsdcTokenId = usdcTokenId;
      }

      // 2) Create developer transfer (Circle returns transaction id; txHash appears after polling).
      const create = await CircleWalletsService.createDeveloperTransfer({
        walletId,
        blockchain,
        destinationAddress,
        amount: amountNum.toFixed(2),
        tokenId: usdcTokenId,
        feeLevel: 'MEDIUM',
        refId,
      });

      const txId = create?.data?.id ? String(create.data.id) : '';
      if (!txId) {
        res.status(500).json({ error: 'Circle did not return transaction id' });
        return;
      }

      // 3) Poll Circle transaction until txHash exists (usually a few seconds).
      const started = Date.now();
      const timeoutMs = 90_000;
      let txHash = '';
      let state = '';
      while (Date.now() - started < timeoutMs) {
        const tx = await CircleWalletsService.getTransactionById(txId);
        const t = tx?.data?.transaction ?? null;
        state = t?.state ? String(t.state) : '';
        txHash = t?.txHash ? String(t.txHash) : '';
        if (txHash) break;
        await new Promise((r) => setTimeout(r, 1200));
      }

      if (!txHash) {
        res.status(504).json({
          error: 'Payment created but txHash was not available yet (timeout). Retry in a few seconds.',
          transactionId: txId,
          state,
        });
        return;
      }

      res.json({
        ok: true,
        transactionId: txId,
        state,
        txHash,
        explorerUrl: ArcRpcService.explorerTxUrl(txHash),
        destinationAddress,
        amount: amountNum.toFixed(2),
        currency: 'USDC',
        blockchain,
      });
    } catch (e) {
      res.status(errStatus(e) ?? 500).json({ error: e instanceof Error ? e.message : 'Test payer payment failed' });
    }
  }

  static async testPayerBalance(req: Request, res: Response) {
    const blockchain = (process.env.TEST_PAYER_BLOCKCHAIN || 'ARC-TESTNET').trim() || 'ARC-TESTNET';
    const walletSetId = (process.env.TEST_PAYER_WALLET_SET_ID || '').trim();
    const walletAddress = (process.env.TEST_PAYER_WALLET_ADDRESS || '').trim();
    const payTo = (process.env.WEB3LAB_X402_PAYTO || '').trim();

    if (!walletSetId || !walletAddress) {
      res.status(500).json({ error: 'Missing TEST_PAYER_WALLET_SET_ID/TEST_PAYER_WALLET_ADDRESS env vars.' });
      return;
    }

    try {
      const balances = await CircleWalletsService.getDeveloperWalletsWithBalances({
        blockchain,
        address: walletAddress,
        walletSetId,
      });
      const wallets = Array.isArray(balances?.data?.wallets) ? balances.data.wallets : [];
      const w = wallets[0];
      const tokenBalances = Array.isArray(w?.tokenBalances) ? w.tokenBalances : [];
      const isUsdc = (b: any) => {
        const sym = String(b?.token?.symbol ?? '').toUpperCase();
        const name = String(b?.token?.name ?? '').toUpperCase();
        return sym.startsWith('USDC') || name.includes('USD COIN') || sym === 'USDC';
      };
      const usdc = tokenBalances.find(isUsdc) ?? null;

      const amount = usdc?.amount != null ? String(usdc.amount) : '0';
      const tokenId = usdc?.token?.id ? String(usdc.token.id) : '';
      const decimals = typeof usdc?.token?.decimals === 'number' ? usdc.token.decimals : null;

      if (tokenId) Web3LabController.testPayerUsdcTokenId = tokenId;
      if (typeof decimals === 'number') Web3LabController.testPayerUsdcDecimals = decimals;

      res.json({
        ok: true,
        blockchain,
        testPayerAddress: walletAddress,
        payTo: payTo || null,
        usdc: {
          amount,
          tokenId: tokenId || null,
          decimals: decimals ?? Web3LabController.testPayerUsdcDecimals ?? 6,
          symbol: usdc?.token?.symbol ? String(usdc.token.symbol) : 'USDC',
        },
      });
    } catch (e) {
      res.status(errStatus(e) ?? 500).json({ error: e instanceof Error ? e.message : 'Balance fetch failed' });
    }
  }

  static async x402Config(req: Request, res: Response) {
    const payTo = process.env.WEB3LAB_X402_PAYTO || '';
    const amount = process.env.WEB3LAB_X402_AMOUNT || '0.01';
    res.json({
      scheme: 'exact',
      network: 'arc-testnet',
      payTo,
      amount,
      currency: 'USDC',
      explorerBase: ArcRpcService.explorerBase(),
    });
  }

  static async x402Resource(req: Request, res: Response) {
    const payTo = process.env.WEB3LAB_X402_PAYTO || '';
    const amount = process.env.WEB3LAB_X402_AMOUNT || '0.01';
    if (!payTo) {
      res.status(500).json({ error: 'Missing WEB3LAB_X402_PAYTO env' });
      return;
    }

    const paymentSig = req.get('payment-signature') || '';
    if (!paymentSig) {
      const paymentRequired = {
        scheme: 'exact',
        network: 'arc-testnet',
        payTo,
        asset: 'USDC',
        maxAmountRequired: amount,
        resource: `${req.protocol}://${req.get('host')}${req.originalUrl}`,
      };
      res.status(402).set('PAYMENT-REQUIRED', JSON.stringify(paymentRequired)).json(paymentRequired);
      return;
    }

    // In this lab, PAYMENT-SIGNATURE carries the Arc txHash.
    const txHash = paymentSig.trim();
    try {
      const amountNum = Number(amount);
      if (!Number.isFinite(amountNum) || amountNum <= 0) {
        res.status(500).json({ error: 'Invalid WEB3LAB_X402_AMOUNT env' });
        return;
      }

      // Use the same verification logic as job creation:
      // - tx status success
      // - either native recipient matches OR ERC-20 Transfer(to=payTo, value>=amount) exists
      const result = await PaymentService.verifyPayment('x402', amountNum, '0xUser', txHash);
      if (!result.success) {
        res.status(402).json({
          error: result.error || 'Payment not verified on Arc',
          txHash,
          explorerUrl: ArcRpcService.explorerTxUrl(txHash),
        });
        return;
      }

      res.json({
        ok: true,
        message: 'Payment verified on Arc (test lab).',
        txHash: result.txHash,
        explorerUrl: ArcRpcService.explorerTxUrl(txHash),
      });
    } catch (e) {
      res.status(402).json({ error: e instanceof Error ? e.message : 'Verification failed', txHash });
    }
  }
}

