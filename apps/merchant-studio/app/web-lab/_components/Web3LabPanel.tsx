'use client';

import { useEffect, useMemo, useState } from 'react';
import { apiBaseUrl } from '../../lib/api';
import { ChallengeExecutor } from '../../web3-lab/_components/ChallengeExecutor';
import { CheckCircle, ChevronLeft, ChevronRight, ExternalLink, Lock, RefreshCw } from 'lucide-react';
import { cn } from '../../lib/cn';
import { Button } from '../../components/ui';

type StepId = 'env' | 'auth' | 'wallet' | 'fund' | 'transfer' | 'verify' | 'modules';

function readLs(key: string, fallback = '') {
  if (typeof window === 'undefined') return fallback;
  return localStorage.getItem(key) || fallback;
}

function writeLs(key: string, value: string) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(key, value);
}

async function fetchJson<T>(
  path: string,
  opts: { method?: string; body?: unknown; userToken?: string } = {}
): Promise<T> {
  const res = await fetch(`${apiBaseUrl()}${path}`, {
    method: opts.method ?? (opts.body ? 'POST' : 'GET'),
    headers: {
      ...(opts.body ? { 'Content-Type': 'application/json' } : {}),
      ...(opts.userToken ? { 'X-User-Token': opts.userToken } : {}),
    },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const text = await res.text();
  const json = text ? JSON.parse(text) : {};
  if (!res.ok) throw new Error(json?.error || `Request failed: ${res.status}`);
  return json as T;
}

export function Web3LabPanel() {
  const [active, setActive] = useState<StepId>('env');
  const [error, setError] = useState<string | null>(null);

  // Auth inputs (user provides these; they come from Circle user-controlled login flows)
  const [circleAppId, setCircleAppId] = useState('');
  const [userToken, setUserToken] = useState('');
  const [encryptionKey, setEncryptionKey] = useState('');
  const [facebookAppId, setFacebookAppId] = useState('');
  const [googleClientId, setGoogleClientId] = useState('');
  const [deviceId, setDeviceId] = useState('');
  const [deviceToken, setDeviceToken] = useState('');
  const [deviceEncryptionKey, setDeviceEncryptionKey] = useState('');
  const [socialProvider, setSocialProvider] = useState<'FACEBOOK' | 'GOOGLE'>('GOOGLE');
  const [socialStatus, setSocialStatus] = useState<string>('');
  const [debugLogs, setDebugLogs] = useState<string[]>([]);
  const [autoLoginHandled, setAutoLoginHandled] = useState(false);
  const [tokenIssuedAt, setTokenIssuedAt] = useState<number>(0);

  const mask = (v: string) => {
    const s = String(v || '');
    if (!s) return '';
    if (s.length <= 10) return `${s.slice(0, 2)}…${s.slice(-2)}`;
    return `${s.slice(0, 4)}…${s.slice(-4)}`;
  };

  const pushDebug = (message: string, extra?: Record<string, unknown>) => {
    const ts = new Date().toISOString();
    const line = `[${ts}] ${message}${extra ? ` ${JSON.stringify(extra)}` : ''}`;
    setDebugLogs((prev) => [line, ...prev].slice(0, 200));
    // eslint-disable-next-line no-console
    console.log('[web-lab:web3]', message, extra ?? '');
  };

  // Env
  const [arcHealth, setArcHealth] = useState<any>(null);
  const [checkingArc, setCheckingArc] = useState(false);

  // Wallets + balances
  const [wallets, setWallets] = useState<any[]>([]);
  const [walletId, setWalletId] = useState<string>('');
  const [walletAddress, setWalletAddress] = useState<string>('');
  const [usdcTokenId, setUsdcTokenId] = useState<string>('');
  const [usdcBalance, setUsdcBalance] = useState<string>('');
  const [balanceTokensHint, setBalanceTokensHint] = useState<string>('');
  const [walletChallengeId, setWalletChallengeId] = useState<string>('');
  const [recentTxs, setRecentTxs] = useState<any[]>([]);
  const [loadingTxs, setLoadingTxs] = useState(false);

  // Transfer
  const [toAddress, setToAddress] = useState('');
  const [amount, setAmount] = useState('0.01');
  const [transferChallengeId, setTransferChallengeId] = useState<string>('');
  const [txHash, setTxHash] = useState<string>('');

  // Verify (manual)
  const [verifyHash, setVerifyHash] = useState('');
  const [verifyResult, setVerifyResult] = useState<any>(null);
  const [verifying, setVerifying] = useState(false);

  // Optional modules
  const [x402Config, setX402Config] = useState<any>(null);
  const [x402Status, setX402Status] = useState<number | null>(null);
  const [x402PaymentRequired, setX402PaymentRequired] = useState<any>(null);
  const [x402TxHash, setX402TxHash] = useState('');
  const [x402Response, setX402Response] = useState<any>(null);

  const [faucetCooldownUntil, setFaucetCooldownUntil] = useState<number>(0);
  const [now, setNow] = useState<number>(Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    setCircleAppId(readLs('web3lab_circle_app_id', process.env.NEXT_PUBLIC_CIRCLE_APP_ID || ''));
    setUserToken(readLs('web3lab_user_token'));
    setEncryptionKey(readLs('web3lab_encryption_key'));
    setTokenIssuedAt(Number(readLs('web3lab_token_issued_at', '0')) || 0);
    setToAddress(readLs('web3lab_to_address'));
    setFacebookAppId(readLs('web3lab_fb_app_id', process.env.NEXT_PUBLIC_FACEBOOK_AUTH_CLIENT_ID || ''));
    setGoogleClientId(readLs('web3lab_google_client_id', process.env.NEXT_PUBLIC_GOOGLE_AUTH_CLIENT_ID || ''));
    setDeviceId(readLs('web3lab_device_id'));
    setDeviceToken(readLs('web3lab_device_token'));
    setDeviceEncryptionKey(readLs('web3lab_device_encryption_key'));
    setSocialProvider((readLs('web3lab_social_provider') as any) || 'GOOGLE');
    setWalletId(readLs('web3lab_wallet_id'));
    setWalletAddress(readLs('web3lab_wallet_address'));
    setUsdcTokenId(readLs('web3lab_usdc_token_id'));
  }, []);

  useEffect(() => writeLs('web3lab_circle_app_id', circleAppId), [circleAppId]);
  useEffect(() => writeLs('web3lab_user_token', userToken.trim()), [userToken]);
  useEffect(() => writeLs('web3lab_encryption_key', encryptionKey.trim()), [encryptionKey]);
  useEffect(() => writeLs('web3lab_token_issued_at', tokenIssuedAt ? String(tokenIssuedAt) : ''), [tokenIssuedAt]);
  useEffect(() => writeLs('web3lab_to_address', toAddress), [toAddress]);
  useEffect(() => writeLs('web3lab_fb_app_id', facebookAppId), [facebookAppId]);
  useEffect(() => writeLs('web3lab_google_client_id', googleClientId), [googleClientId]);
  useEffect(() => writeLs('web3lab_device_id', deviceId), [deviceId]);
  useEffect(() => writeLs('web3lab_device_token', deviceToken), [deviceToken]);
  useEffect(() => writeLs('web3lab_device_encryption_key', deviceEncryptionKey), [deviceEncryptionKey]);
  useEffect(() => writeLs('web3lab_social_provider', socialProvider), [socialProvider]);
  useEffect(() => writeLs('web3lab_wallet_id', walletId), [walletId]);
  useEffect(() => writeLs('web3lab_wallet_address', walletAddress), [walletAddress]);
  useEffect(() => writeLs('web3lab_usdc_token_id', usdcTokenId), [usdcTokenId]);

  const steps = useMemo(
    () =>
      [
        { id: 'env', title: 'Environment', subtitle: 'Check Arc RPC' },
        { id: 'auth', title: 'Circle Auth', subtitle: 'Google login → tokens' },
        { id: 'wallet', title: 'Wallet', subtitle: 'Initialize + select' },
        { id: 'fund', title: 'Fund', subtitle: 'USDC balance + activity' },
        { id: 'transfer', title: 'Send', subtitle: 'Create + execute transfer' },
        { id: 'verify', title: 'Verify', subtitle: 'ArcScan + RPC proof' },
        { id: 'modules', title: 'Optional', subtitle: 'x402 / Gateway / Bridge' },
      ] as const,
    []
  );

  const canCircle = Boolean(userToken.trim() && encryptionKey.trim() && circleAppId.trim());
  const canSocialLogin =
    Boolean(circleAppId) &&
    Boolean(deviceToken && deviceEncryptionKey) &&
    (socialProvider === 'FACEBOOK' ? Boolean(facebookAppId) : Boolean(googleClientId));

  const stepDone = useMemo(() => {
    const hasFunds = Number(usdcBalance || '0') > 0;
    const hasWallet = Boolean(walletId && walletAddress);
    const hasTx = Boolean(txHash);
    const hasVerified = Boolean(verifyResult?.confirmed);
    return {
      env: Boolean(arcHealth?.chainIdHex),
      auth: Boolean(canCircle),
      wallet: hasWallet,
      fund: hasFunds,
      transfer: hasTx,
      verify: hasVerified,
      modules: false,
    } as Record<StepId, boolean>;
  }, [arcHealth?.chainIdHex, canCircle, usdcBalance, walletId, walletAddress, txHash, verifyResult?.confirmed]);

  const stepOrder = useMemo<StepId[]>(() => ['env', 'auth', 'wallet', 'fund', 'transfer', 'verify', 'modules'], []);

  const progress = useMemo(() => {
    const required: StepId[] = ['env', 'auth', 'wallet', 'fund', 'transfer', 'verify'];
    const completed = required.filter((id) => stepDone[id]).length;
    const next = required.find((id) => !stepDone[id]) ?? 'modules';
    const pct = Math.round((completed / required.length) * 100);
    return { completed, total: required.length, pct, next };
  }, [stepDone]);

  // If we got redirected back from Google/Facebook, the OAuth tokens/errors arrive in the URL hash.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const hash = window.location.hash || '';
    if (!hash) return;

    setActive('auth');

    try {
      const params = new URLSearchParams(hash.startsWith('#') ? hash.slice(1) : hash);
      const err = params.get('error');
      const subtype = params.get('error_subtype');
      const flowName = params.get('flowName');
      const redirectUri = params.get('redirect_uri');

      pushDebug('oauth hash detected', {
        hasError: Boolean(err),
        error: err || '',
        error_subtype: subtype || '',
        flowName: flowName || '',
        redirect_uri: redirectUri || '',
        keys: Array.from(params.keys()).slice(0, 12),
      });

      if (err) {
        setSocialStatus('OAuth returned an error (see Debug logs).');
        setError(`OAuth error: ${err}${subtype ? ` (${subtype})` : ''}`);
      }
    } catch (e) {
      pushDebug('oauth hash parse failed', { message: e instanceof Error ? e.message : String(e) });
    }
  }, []);

  // Auto-handle the post-login redirect once, after we have configs loaded from localStorage.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (autoLoginHandled) return;
    const hash = window.location.hash || '';
    if (!hash) return;
    if (!canSocialLogin) {
      pushDebug('hash present but sdk not ready yet', {
        hasCircleAppId: Boolean(circleAppId),
        hasDeviceToken: Boolean(deviceToken),
        hasDeviceEncryptionKey: Boolean(deviceEncryptionKey),
        hasGoogleClientId: Boolean(googleClientId),
        hasFacebookAppId: Boolean(facebookAppId),
      });
      return;
    }

    setAutoLoginHandled(true);
    setSocialStatus('Detected OAuth redirect. Finalizing login with Circle…');
    pushDebug('auto-init SDK to finalize login');
    initWebSdk().catch((e) => {
      pushDebug('auto-init SDK failed', { message: e instanceof Error ? e.message : String(e) });
      setError(e instanceof Error ? e.message : 'Failed to finalize social login');
    });
  }, [autoLoginHandled, canSocialLogin, circleAppId, deviceToken, deviceEncryptionKey, googleClientId, facebookAppId]);

  const initWebSdk = async () => {
    const mod = await import('@circle-fin/w3s-pw-web-sdk');
    const W3SSdk = (mod as any).W3SSdk ?? (mod as any).default ?? (mod as any);

    // Keep everything under /web-lab (this page)
    const redirectUri = `${window.location.origin}/web-lab`;

    pushDebug('initWebSdk()', {
      circleAppId,
      redirectUri,
      socialProvider,
      hasDeviceToken: Boolean(deviceToken),
      hasDeviceEncryptionKey: Boolean(deviceEncryptionKey),
      googleClientId: googleClientId ? mask(googleClientId) : '',
      facebookAppId: facebookAppId ? mask(facebookAppId) : '',
      deviceToken: deviceToken ? mask(deviceToken) : '',
      deviceEncryptionKey: deviceEncryptionKey ? mask(deviceEncryptionKey) : '',
      hashPresent: typeof window === 'undefined' ? false : Boolean(window.location.hash),
    });

    const loginConfigs: any = {
      deviceToken,
      deviceEncryptionKey,
    };

    if (facebookAppId) {
      loginConfigs.facebook = { appId: facebookAppId, redirectUri };
    }

    if (googleClientId) {
      loginConfigs.google = { clientId: googleClientId, redirectUri, selectAccountPrompt: true };
    }

    const onLoginComplete = (err: any, result: any) => {
      pushDebug('socialLoginComplete', {
        hasError: Boolean(err),
        errorMessage: err?.message ? String(err.message) : '',
        hasResult: Boolean(result),
        hasUserToken: Boolean(result?.userToken),
        hasEncryptionKey: Boolean(result?.encryptionKey),
      });
      if (err) {
        setSocialStatus(`Social login error: ${err?.message ?? 'Error'}`);
        setError(err?.message ?? 'Social login failed');
        return;
      }
      if (result?.userToken && result?.encryptionKey) {
        setUserToken(String(result.userToken).trim());
        setEncryptionKey(String(result.encryptionKey).trim());
        setTokenIssuedAt(Date.now());
        setSocialStatus('Social login complete. userToken + encryptionKey filled.');
      } else {
        setSocialStatus('Social login returned without token pair.');
      }
    };

    const sdk = new W3SSdk(
      {
        appSettings: { appId: circleAppId },
        loginConfigs,
      },
      onLoginComplete
    );

    pushDebug('sdk constructed', {
      hasGetDeviceId: typeof (sdk as any)?.getDeviceId === 'function',
      hasPerformLogin: typeof (sdk as any)?.performLogin === 'function',
    });

    return sdk;
  };

  const getDeviceIdFromSdk = async () => {
    setError(null);
    setSocialStatus('');
    try {
      if (!circleAppId) throw new Error('Circle App ID required');
      pushDebug('getDeviceId: start');
      const sdk = await initWebSdk();
      const id = (await (sdk as any).getDeviceId?.()) as any;
      pushDebug('getDeviceId: returned', { deviceId: id ? String(id) : '' });
      if (!id) throw new Error('SDK did not return a deviceId');
      setDeviceId(String(id));
      setSocialStatus('Device ID generated.');
    } catch (e) {
      pushDebug('getDeviceId: error', { message: e instanceof Error ? e.message : String(e) });
      setError(e instanceof Error ? e.message : 'Failed to get deviceId');
    }
  };

  const requestDeviceTokenForSocial = async () => {
    setError(null);
    setSocialStatus('');
    try {
      if (!deviceId) throw new Error('deviceId required (click "Get deviceId" first)');
      pushDebug('device-token: request', { deviceId });
      const data = await fetchJson<any>('/api/web3-lab/circle/auth/device-token/social', {
        method: 'POST',
        body: { deviceId },
      });
      const dt = data?.data?.deviceToken;
      const dek = data?.data?.deviceEncryptionKey;
      pushDebug('device-token: response', {
        hasDeviceToken: Boolean(dt),
        hasDeviceEncryptionKey: Boolean(dek),
        deviceToken: dt ? mask(String(dt)) : '',
        deviceEncryptionKey: dek ? mask(String(dek)) : '',
      });
      if (!dt || !dek) throw new Error('Circle did not return deviceToken/deviceEncryptionKey');
      setDeviceToken(String(dt));
      setDeviceEncryptionKey(String(dek));
      setSocialStatus('Device token acquired. Ready to login.');
    } catch (e) {
      pushDebug('device-token: error', { message: e instanceof Error ? e.message : String(e) });
      setError(e instanceof Error ? e.message : 'Failed to get device token');
    }
  };

  const startSocialLogin = async () => {
    setError(null);
    setSocialStatus('');
    try {
      if (!canSocialLogin) {
        throw new Error('Missing Circle App ID / provider ID / device token pair');
      }
      const providerValue = socialProvider === 'GOOGLE' ? 'Google' : 'Facebook';
      pushDebug('performLogin: start', {
        socialProvider,
        providerValue,
        origin: typeof window === 'undefined' ? '' : window.location.origin,
        protocol: typeof window === 'undefined' ? '' : window.location.protocol,
      });
      const sdk = await initWebSdk();
      if (typeof (sdk as any).performLogin === 'function') {
        await (sdk as any).performLogin(providerValue as any);
        pushDebug('performLogin: called', { socialProvider, providerValue });
      } else {
        throw new Error('SDK performLogin method not available');
      }
      setSocialStatus(`Started ${socialProvider} login… (you may be redirected)`);
    } catch (e) {
      pushDebug('performLogin: error', { message: e instanceof Error ? e.message : String(e) });
      setError(e instanceof Error ? e.message : 'Failed to start social login');
    }
  };

  const checkArc = async () => {
    setError(null);
    setCheckingArc(true);
    try {
      const data = await fetchJson<any>('/api/web3-lab/arc/health');
      setArcHealth(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Arc check failed');
    } finally {
      setCheckingArc(false);
    }
  };

  const refreshWallets = async () => {
    setError(null);
    try {
      const data = await fetchJson<any>('/api/web3-lab/circle/wallets?blockchain=ARC-TESTNET', { userToken });
      const items = Array.isArray(data?.data?.wallets) ? data.data.wallets : [];
      setWallets(items);
      const selected = items.find((w: any) => w.id === walletId) ?? items[0];
      if (selected) {
        setWalletId(selected.id);
        setWalletAddress(selected.address);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Wallets fetch failed');
    }
  };

  const createInitializeChallenge = async () => {
    setError(null);
    try {
      const data = await fetchJson<any>('/api/web3-lab/circle/user/initialize', {
        userToken,
        body: { blockchain: 'ARC-TESTNET', accountType: 'EOA' },
      });
      setWalletChallengeId(data?.data?.challengeId || '');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Initialize user failed');
    }
  };

  const createWalletChallenge = async () => {
    setError(null);
    try {
      const data = await fetchJson<any>('/api/web3-lab/circle/wallets/create-challenge', {
        userToken,
        body: { blockchain: 'ARC-TESTNET', accountType: 'EOA' },
      });
      setWalletChallengeId(data?.data?.challengeId || '');
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Create wallet challenge failed';
      if (/pin/i.test(msg)) {
        setError(`${msg} — click “Initialize user (set PIN)” once, then retry.`);
      } else {
        setError(msg);
      }
    }
  };

  const refreshRecentTxs = async () => {
    if (!canCircle) return;
    setLoadingTxs(true);
    try {
      const data = await fetchJson<any>('/api/web3-lab/circle/transactions', { userToken });
      const txs = Array.isArray(data?.data?.transactions) ? data.data.transactions : [];
      const filtered = walletId ? txs.filter((t: any) => t?.walletId === walletId) : txs;
      setRecentTxs(filtered.slice(0, 10));
    } catch {
      // ignore
    } finally {
      setLoadingTxs(false);
    }
  };

  const loadBalance = async () => {
    setError(null);
    if (!walletId) return;
    try {
      const data = await fetchJson<any>(`/api/web3-lab/circle/wallets/${encodeURIComponent(walletId)}/balances`, {
        userToken,
      });
      const balances = (data?.data?.tokenBalances ?? data?.data?.balances ?? data?.data?.tokenBalance ?? []) as any[];
      const list = Array.isArray(balances) ? balances : [];

      const isUsdc = (b: any) => {
        const sym = String(b?.token?.symbol ?? b?.tokenSymbol ?? '').toUpperCase();
        const name = String(b?.token?.name ?? '').toUpperCase();
        return sym.startsWith('USDC') || name.includes('USD COIN') || name === 'USDC';
      };

      const usdc =
        list.find((b) => String(b?.token?.symbol ?? '').toUpperCase() === 'USDC') ??
        list.find((b) => String(b?.token?.symbol ?? '').toUpperCase() === 'USDC-TESTNET') ??
        list.find(isUsdc) ??
        null;

      const amount = usdc?.amount ?? usdc?.availableAmount ?? usdc?.balance ?? null;
      const tokenId = usdc?.token?.id ?? usdc?.tokenId ?? null;

      setUsdcBalance(amount != null ? String(amount) : '');
      setUsdcTokenId(tokenId != null ? String(tokenId) : '');

      const tokenSyms = list
        .map((b) => String(b?.token?.symbol ?? b?.tokenSymbol ?? '').trim())
        .filter(Boolean);
      setBalanceTokensHint(tokenSyms.length ? tokenSyms.slice(0, 10).join(', ') : '');

      void refreshRecentTxs();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Balance fetch failed');
    }
  };

  const drip = async () => {
    setError(null);
    try {
      setFaucetCooldownUntil(Date.now() + 45_000);
      await fetchJson<any>('/api/web3-lab/circle/faucet/drip', { method: 'POST', body: { address: walletAddress } });
      await loadBalance();
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Faucet failed';
      if (/cooldown/i.test(msg) || /429/.test(msg)) {
        setFaucetCooldownUntil((prev) => Math.max(prev, Date.now() + 30_000));
      } else {
        setFaucetCooldownUntil(0);
      }
      setError(
        e instanceof Error
          ? `${e.message} (If faucet fails, use https://faucet.circle.com for Arc Testnet)`
          : 'Faucet failed'
      );
    }
  };

  const createTransferChallenge = async () => {
    setError(null);
    try {
      const data = await fetchJson<any>('/api/web3-lab/circle/transactions/transfer-challenge', {
        userToken,
        body: { walletId, destinationAddress: toAddress, amount, tokenId: usdcTokenId, feeLevel: 'MEDIUM' },
      });
      setTransferChallengeId(data?.data?.challengeId || '');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Transfer challenge failed');
    }
  };

  const pollLatestTx = async () => {
    setError(null);
    try {
      const data = await fetchJson<any>('/api/web3-lab/circle/transactions', { userToken });
      const txs = Array.isArray(data?.data?.transactions) ? data.data.transactions : [];
      const filtered = walletId ? txs.filter((t: any) => t?.walletId === walletId) : txs;
      setRecentTxs(filtered.slice(0, 10));
      const latest = txs.find((t: any) => t.walletId === walletId && t.txHash) ?? txs[0];
      if (latest?.txHash) {
        setTxHash(String(latest.txHash));
      }
      return latest;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Transactions fetch failed');
      return null;
    }
  };

  const verify = async (hash: string) => {
    setError(null);
    setVerifying(true);
    try {
      const data = await fetchJson<any>(`/api/web3-lab/arc/tx/${encodeURIComponent(hash)}`);
      setVerifyResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Verify failed');
    } finally {
      setVerifying(false);
    }
  };

  const loadX402Config = async () => {
    setError(null);
    try {
      const data = await fetchJson<any>('/api/web3-lab/x402/config');
      setX402Config(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'x402 config failed');
    }
  };

  const requestX402 = async (tx?: string) => {
    setError(null);
    setX402Response(null);
    setX402PaymentRequired(null);
    setX402Status(null);
    try {
      const res = await fetch(`${apiBaseUrl()}/api/web3-lab/x402/resource`, {
        method: 'GET',
        headers: tx ? { 'PAYMENT-SIGNATURE': tx } : {},
      });
      setX402Status(res.status);
      const text = await res.text();
      const json = text ? JSON.parse(text) : {};
      if (res.status === 402) {
        setX402PaymentRequired(json);
      } else {
        setX402Response(json);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'x402 request failed');
    }
  };

  useEffect(() => {
    if (txHash) {
      setVerifyHash(txHash);
    }
  }, [txHash]);

  return (
    <div className="space-y-4 md:space-y-5">
      <div className="space-y-1">
        <h2 className="text-xl font-black text-black">Web3 Testing</h2>
        <p className="text-gray-700 font-medium text-sm">Prove Arc + USDC + Circle Wallets end-to-end on testnet.</p>
        <div className="text-xs text-black/60 font-bold">
          Arc RPC: <span className="font-mono">https://rpc.testnet.arc.network</span> • Explorer:{' '}
          <span className="font-mono">testnet.arcscan.app</span>
        </div>
      </div>

      {error && (
        <div className="bg-pink-100 border-[3px] border-black text-black p-4 text-sm font-bold shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Stepper */}
        <div className="lg:col-span-1">
          <div className="bg-white border-4 border-black shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] overflow-hidden">
            <div className="px-4 py-3 bg-yellow-300 border-b-4 border-black">
              <div className="text-sm font-black text-black">CHECKLIST</div>
              <div className="text-xs font-bold text-black/70 mt-1">Complete steps top-to-bottom.</div>
            </div>
            <div className="p-2">
              {steps.map((s) => {
                const idx = stepOrder.indexOf(s.id as StepId);
                const nextIdx = stepOrder.indexOf(progress.next);
                const done = Boolean(stepDone[s.id as StepId]);
                const locked = idx > nextIdx && !done;
                const isActive = active === (s.id as StepId);

                return (
                  <button
                    key={s.id}
                    onClick={() => !locked && setActive(s.id as StepId)}
                    disabled={locked}
                    className={cn(
                      'w-full text-left px-3 py-2.5 transition-all border-[3px] border-black',
                      'shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[-1px] hover:translate-y-[-1px]',
                      isActive
                        ? 'bg-yellow-300 text-black'
                        : locked
                          ? 'bg-white text-black/40 opacity-80'
                          : 'bg-white text-black hover:bg-pink-100'
                    )}
                  >
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5">
                        {done ? (
                          <CheckCircle size={18} className="text-black" />
                        ) : locked ? (
                          <Lock size={18} className="text-black/40" />
                        ) : (
                          <div className="h-[18px] w-[18px] rounded-full bg-white border-2 border-black text-black text-[11px] font-black flex items-center justify-center">
                            {idx + 1}
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-black leading-5">
                          {s.title}{' '}
                          {done && <span className="ml-1 text-[10px] uppercase tracking-widest text-black/60">Done</span>}
                        </div>
                        <div className="text-xs text-black/60 font-bold mt-0.5">{s.subtitle}</div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="lg:col-span-3 space-y-6">
          <div className="bg-white border-4 border-black shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] p-5">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="min-w-0">
                <div className="text-sm font-black text-black">
                  Progress: {progress.completed}/{progress.total} completed
                </div>
                <div className="text-xs text-black/60 font-bold mt-1">
                  Next up:{' '}
                  <span className="font-black text-black">{steps.find((s) => s.id === progress.next)?.title ?? 'Optional'}</span>
                </div>
                <div className="mt-3 border-[3px] border-black bg-white shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] overflow-hidden">
                  <div className="h-3 bg-black" style={{ width: `${progress.pct}%` }} />
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  type="button"
                  onClick={() => {
                    const idx = stepOrder.indexOf(active);
                    if (idx > 0) setActive(stepOrder[idx - 1]);
                  }}
                  disabled={stepOrder.indexOf(active) === 0}
                >
                  <ChevronLeft size={16} /> Back
                </Button>
                <Button type="button" onClick={() => setActive(progress.next)}>
                  Go to next <ChevronRight size={16} />
                </Button>
              </div>
            </div>
          </div>

          {/* Step 0 */}
          {active === 'env' && (
            <div className="bg-white border-4 border-black shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <div className="text-lg font-black text-black">Step 0 — Environment</div>
                  <div className="text-sm text-black/60 font-bold">Validate Arc RPC connectivity.</div>
                </div>
                <Button onClick={checkArc} disabled={checkingArc}>
                  {checkingArc ? 'Checking...' : 'Check Arc RPC'}
                </Button>
              </div>

              {arcHealth && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div className="bg-white border-[3px] border-black p-4 shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
                    <div className="text-xs text-black/60 uppercase tracking-widest font-black">Chain</div>
                    <div className="mt-2 font-mono text-black font-bold">{arcHealth.chainIdHex}</div>
                  </div>
                  <div className="bg-white border-[3px] border-black p-4 shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
                    <div className="text-xs text-black/60 uppercase tracking-widest font-black">Latest block</div>
                    <div className="mt-2 font-mono text-black font-bold">{arcHealth.blockNumberHex}</div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Step 1 */}
          {active === 'auth' && (
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
              <div className="text-lg font-bold text-gray-900">Step 1 — Circle Auth (User-Controlled)</div>
              <p className="text-sm text-gray-500 mt-1">
                Paste a valid <span className="font-mono">userToken</span> + <span className="font-mono">encryptionKey</span> from Circle.
                You also need the Circle App ID.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                {tokenIssuedAt ? (
                  <span className="inline-flex items-center gap-2 text-gray-700 bg-gray-50 border border-gray-200 px-3 py-2 rounded-lg font-medium">
                    Session refreshed {Math.max(1, Math.round((now - tokenIssuedAt) / 60000))} min ago (Circle session ~60 min)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-2 text-gray-700 bg-gray-50 border border-gray-200 px-3 py-2 rounded-lg font-medium">
                    No active session yet — login with Google/Facebook below
                  </span>
                )}
              </div>

              <div className="mt-6 rounded-xl border border-gray-200 bg-gray-50 p-5">
                <div className="min-w-0">
                  <div className="text-sm font-bold text-gray-900">Social login (optional)</div>
                  <div className="text-xs text-gray-600 mt-1">
                    Requires provider IDs set in Circle Console + provider-side redirect allowlist.
                  </div>
                  <div className="mt-2 text-xs text-gray-500 font-mono">
                    Redirect URL: {typeof window === 'undefined' ? 'http(s)://<host>/web-lab' : `${window.location.origin}/web-lab`}
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold tracking-widest uppercase">Provider</label>
                    <select
                      value={socialProvider}
                      onChange={(e) => setSocialProvider(e.target.value as any)}
                      className="mt-2 h-11 w-full px-4 border border-gray-200 rounded-lg bg-white text-sm font-medium"
                    >
                      <option value="FACEBOOK">Facebook</option>
                      <option value="GOOGLE">Google</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold tracking-widest uppercase">
                      {socialProvider === 'FACEBOOK' ? 'Facebook App ID' : 'Google Client ID'}
                    </label>
                    <input
                      value={socialProvider === 'FACEBOOK' ? facebookAppId : googleClientId}
                      onChange={(e) => (socialProvider === 'FACEBOOK' ? setFacebookAppId(e.target.value) : setGoogleClientId(e.target.value))}
                      className="mt-2 h-11 w-full px-4 border border-gray-200 rounded-lg font-mono text-sm"
                      placeholder={socialProvider === 'FACEBOOK' ? 'NEXT_PUBLIC_FACEBOOK_AUTH_CLIENT_ID' : 'NEXT_PUBLIC_GOOGLE_AUTH_CLIENT_ID'}
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold tracking-widest uppercase">deviceId</label>
                    <input
                      value={deviceId}
                      onChange={(e) => setDeviceId(e.target.value)}
                      className="mt-2 h-11 w-full px-4 border border-gray-200 rounded-lg font-mono text-xs"
                      placeholder="Click 'Get deviceId' to generate"
                    />
                  </div>

                  <div className="flex items-end gap-2">
                    <button
                      type="button"
                      onClick={getDeviceIdFromSdk}
                      disabled={!circleAppId}
                      className="h-11 px-4 rounded-lg bg-white border border-gray-200 text-gray-900 font-medium hover:bg-gray-50 disabled:opacity-60"
                    >
                      Get deviceId
                    </button>
                    <button
                      type="button"
                      onClick={requestDeviceTokenForSocial}
                      disabled={!deviceId}
                      className="h-11 px-4 rounded-lg bg-white border border-gray-200 text-gray-900 font-medium hover:bg-gray-50 disabled:opacity-60"
                    >
                      Get deviceToken
                    </button>
                    <button
                      type="button"
                      onClick={startSocialLogin}
                      disabled={!canSocialLogin}
                      className="h-11 px-4 rounded-lg bg-gray-900 text-white font-medium hover:bg-gray-800 disabled:opacity-60"
                    >
                      Login
                    </button>
                  </div>
                </div>

                {socialStatus && <div className="mt-3 text-xs text-gray-700">{socialStatus}</div>}

                <div className="mt-4 rounded-lg border border-gray-200 bg-white">
                  <div className="flex items-center justify-between px-3 py-2 border-b border-gray-100">
                    <div className="text-xs font-bold tracking-widest uppercase text-gray-700">Debug logs</div>
                    <button
                      type="button"
                      onClick={() => setDebugLogs([])}
                      className="text-xs font-medium text-gray-700 hover:text-gray-900"
                    >
                      Clear
                    </button>
                  </div>
                  <div className="max-h-48 overflow-auto p-3">
                    {debugLogs.length === 0 ? (
                      <div className="text-xs text-gray-500">No logs yet.</div>
                    ) : (
                      <pre className="text-[11px] leading-4 whitespace-pre-wrap break-words text-gray-900 font-mono">{debugLogs.join('\n')}</pre>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold tracking-widest uppercase">Circle App ID</label>
                  <input
                    value={circleAppId}
                    onChange={(e) => setCircleAppId(e.target.value)}
                    className="mt-2 h-11 w-full px-4 border border-gray-200 rounded-lg font-mono text-sm"
                    placeholder="NEXT_PUBLIC_CIRCLE_APP_ID"
                  />
                </div>
                <div />
                <div>
                  <label className="text-xs font-bold tracking-widest uppercase">userToken</label>
                  <textarea
                    value={userToken}
                    onChange={(e) => setUserToken(e.target.value)}
                    className="mt-2 w-full px-4 py-3 border border-gray-200 rounded-lg font-mono text-xs h-28"
                    placeholder="Paste userToken here"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold tracking-widest uppercase">encryptionKey</label>
                  <textarea
                    value={encryptionKey}
                    onChange={(e) => setEncryptionKey(e.target.value)}
                    className="mt-2 w-full px-4 py-3 border border-gray-200 rounded-lg font-mono text-xs h-28"
                    placeholder="Paste encryptionKey here"
                  />
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between gap-4">
                <div className="text-xs text-gray-600">
                  {stepDone.auth ? (
                    <span className="inline-flex items-center gap-2 text-black bg-white border-[3px] border-black px-3 py-2 font-bold shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
                      <CheckCircle size={16} /> Step complete (tokens ready)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-2 text-gray-700 bg-gray-50 border border-gray-200 px-3 py-2 rounded-lg font-medium">
                      Complete auth to proceed
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setActive('wallet')}
                  disabled={!stepDone.auth}
                  className="h-11 px-4 rounded-lg bg-gray-900 text-white font-medium hover:bg-gray-800 disabled:opacity-50 inline-flex items-center gap-2"
                >
                  Continue to Wallet <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}

          {/* Step 2 */}
          {active === 'wallet' && (
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-lg font-bold text-gray-900">Step 2 — Create / Select Arc Wallet</div>
                  <div className="text-sm text-gray-500">Initialize user once, then create/select wallets.</div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={createInitializeChallenge}
                    disabled={!canCircle}
                    className="h-10 px-4 rounded-lg bg-gray-900 text-white font-medium hover:bg-gray-800 disabled:opacity-60"
                  >
                    Initialize user (set PIN)
                  </button>
                  <button
                    onClick={createWalletChallenge}
                    disabled={!canCircle}
                    className="h-10 px-4 border-[3px] border-black bg-black text-yellow-300 font-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[-1px] hover:translate-y-[-1px] disabled:opacity-60"
                  >
                    Create wallet challenge
                  </button>
                  <button
                    onClick={refreshWallets}
                    disabled={!canCircle}
                    className="h-10 px-4 rounded-lg bg-white border border-gray-200 text-gray-900 font-medium hover:bg-gray-50 disabled:opacity-60 inline-flex items-center gap-2"
                  >
                    <RefreshCw size={16} /> Refresh
                  </button>
                </div>
              </div>

              {walletChallengeId && (
                <div className="mt-4">
                  <ChallengeExecutor
                    appId={circleAppId}
                    userToken={userToken}
                    encryptionKey={encryptionKey}
                    challengeId={walletChallengeId}
                    onComplete={() => {
                      refreshWallets();
                    }}
                  />
                </div>
              )}

              <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                  <div className="text-xs text-gray-500 uppercase tracking-widest font-bold">Wallet ID</div>
                  <div className="mt-2 font-mono text-xs break-all">{walletId || '—'}</div>
                </div>
                <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                  <div className="text-xs text-gray-500 uppercase tracking-widest font-bold">Address</div>
                  <div className="mt-2 font-mono text-xs break-all">{walletAddress || '—'}</div>
                </div>
              </div>

              {wallets.length > 0 && (
                <div className="mt-4">
                  <label className="text-xs font-bold tracking-widest uppercase">Select wallet</label>
                  <select
                    value={walletId}
                    onChange={(e) => {
                      const next = wallets.find((w) => w.id === e.target.value);
                      setWalletId(e.target.value);
                      setWalletAddress(next?.address || '');
                    }}
                    className="mt-2 h-11 w-full px-4 border border-gray-200 rounded-lg bg-white font-mono text-xs"
                  >
                    {wallets.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.blockchain} • {w.accountType} • {String(w.address).slice(0, 10)}…
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="mt-6 flex items-center justify-between gap-4">
                <div className="text-xs text-gray-600">
                  {stepDone.wallet ? (
                    <span className="inline-flex items-center gap-2 text-black bg-white border-[3px] border-black px-3 py-2 font-bold shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
                      <CheckCircle size={16} /> Wallet selected
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-2 text-gray-700 bg-gray-50 border border-gray-200 px-3 py-2 rounded-lg font-medium">
                      Create/refresh to select a wallet
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setActive('fund')}
                  disabled={!stepDone.wallet}
                  className="h-11 px-4 rounded-lg bg-gray-900 text-white font-medium hover:bg-gray-800 disabled:opacity-50 inline-flex items-center gap-2"
                >
                  Continue to Fund <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}

          {/* Step 3 */}
          {active === 'fund' && (
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-lg font-bold text-gray-900">Step 3 — Fund + Balance</div>
                  <div className="text-sm text-gray-500">Drip testnet USDC, then read tokenId + balance.</div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={drip}
                    disabled={!walletAddress || now < faucetCooldownUntil}
                    className="h-10 px-4 border-[3px] border-black bg-black text-yellow-300 font-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[-1px] hover:translate-y-[-1px] disabled:opacity-60"
                  >
                    {now < faucetCooldownUntil ? `Wait ${Math.ceil((faucetCooldownUntil - now) / 1000)}s` : 'Request testnet USDC'}
                  </button>
                  <button
                    onClick={loadBalance}
                    disabled={!canCircle || !walletId}
                    className="h-10 px-4 rounded-lg bg-white border border-gray-200 text-gray-900 font-medium hover:bg-gray-50 disabled:opacity-60"
                  >
                    Refresh balance
                  </button>
                  <button
                    onClick={refreshRecentTxs}
                    disabled={!canCircle || loadingTxs}
                    className="h-10 px-4 rounded-lg bg-white border border-gray-200 text-gray-900 font-medium hover:bg-gray-50 disabled:opacity-60"
                  >
                    {loadingTxs ? 'Refreshing…' : 'Refresh activity'}
                  </button>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                  <div className="text-xs text-gray-500 uppercase tracking-widest font-bold">USDC balance</div>
                  <div className="mt-2 text-2xl font-bold text-gray-900">{usdcBalance ? Number(usdcBalance).toFixed(6) : '—'}</div>
                  {!usdcBalance && balanceTokensHint && (
                    <div className="mt-2 text-xs text-gray-600">
                      Balance API tokens: <span className="font-mono">{balanceTokensHint}</span>
                    </div>
                  )}
                </div>
                <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                  <div className="text-xs text-gray-500 uppercase tracking-widest font-bold">USDC tokenId</div>
                  <div className="mt-2 font-mono text-xs break-all">{usdcTokenId || '—'}</div>
                </div>
              </div>

              <div className="mt-6 flex justify-end">
                <button
                  type="button"
                  onClick={() => setActive('transfer')}
                  disabled={!stepDone.fund}
                  className="h-11 px-4 rounded-lg bg-gray-900 text-white font-medium hover:bg-gray-800 disabled:opacity-50 inline-flex items-center gap-2"
                >
                  Continue to Send USDC <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}

          {/* Step 4 */}
          {active === 'transfer' && (
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
              <div className="text-lg font-bold text-gray-900">Step 4 — Send USDC</div>
              <div className="text-sm text-gray-500 mt-1">This creates a transfer challenge. Execute it to broadcast the transaction.</div>

              <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold tracking-widest uppercase">To address</label>
                  <input
                    value={toAddress}
                    onChange={(e) => setToAddress(e.target.value)}
                    className="mt-2 h-11 w-full px-4 border border-gray-200 rounded-lg font-mono text-xs"
                    placeholder="0x…"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold tracking-widest uppercase">Amount (USDC)</label>
                  <input
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="mt-2 h-11 w-full px-4 border border-gray-200 rounded-lg font-mono text-sm"
                    placeholder="0.01"
                  />
                </div>
              </div>

              <div className="mt-4 flex gap-2">
                <button
                  onClick={createTransferChallenge}
                  disabled={!canCircle || !walletId || !toAddress || !usdcTokenId}
                  className="h-11 px-4 border-[3px] border-black bg-black text-yellow-300 font-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[-1px] hover:translate-y-[-1px] disabled:opacity-60"
                >
                  Create transfer challenge
                </button>
                <button
                  onClick={pollLatestTx}
                  disabled={!canCircle}
                  className="h-11 px-4 rounded-lg bg-white border border-gray-200 text-gray-900 font-medium hover:bg-gray-50 disabled:opacity-60"
                >
                  Poll latest tx
                </button>
              </div>

              {transferChallengeId && (
                <div className="mt-4">
                  <ChallengeExecutor
                    appId={circleAppId}
                    userToken={userToken}
                    encryptionKey={encryptionKey}
                    challengeId={transferChallengeId}
                    onComplete={async () => {
                      await pollLatestTx();
                    }}
                  />
                </div>
              )}

              {txHash && (
                <div className="mt-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
                  <div className="text-xs text-gray-500 uppercase tracking-widest font-bold">txHash</div>
                  <div className="mt-2 flex flex-col gap-2">
                    <div className="font-mono text-xs break-all text-gray-900">{txHash}</div>
                    <a
                      href={`${(arcHealth?.explorerBase ? String(arcHealth.explorerBase) : 'https://testnet.arcscan.app').replace(/\/$/, '')}/tx/${txHash}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-bold text-black hover:underline"
                    >
                      View on ArcScan <ExternalLink size={14} />
                    </a>
                  </div>
                </div>
              )}

              <div className="mt-6 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setVerifyHash(txHash);
                    setActive('verify');
                  }}
                  disabled={!txHash}
                  className="h-11 px-4 rounded-lg bg-gray-900 text-white font-medium hover:bg-gray-800 disabled:opacity-50 inline-flex items-center gap-2"
                >
                  Continue to Verify <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}

          {/* Step 5 */}
          {active === 'verify' && (
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
              <div className="text-lg font-bold text-gray-900">Step 5 — Verify on ArcScan + RPC</div>
              <div className="text-sm text-gray-500 mt-1">Paste any tx hash and verify it.</div>

              <div className="mt-6 flex gap-2">
                <input
                  value={verifyHash}
                  onChange={(e) => setVerifyHash(e.target.value)}
                  className="h-11 flex-1 px-4 border border-gray-200 rounded-lg font-mono text-xs"
                  placeholder="0x…"
                />
                <button
                  onClick={() => verify(verifyHash)}
                  disabled={!verifyHash || verifying}
                  className="h-11 px-4 border-[3px] border-black bg-black text-yellow-300 font-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[-1px] hover:translate-y-[-1px] disabled:opacity-60"
                >
                  {verifying ? 'Verifying…' : 'Verify'}
                </button>
              </div>

              {verifyResult?.explorerUrl && (
                <div className="mt-4 flex items-center justify-between gap-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
                  <div className="min-w-0">
                    <div className="text-xs text-gray-500 uppercase tracking-widest font-bold">Arc Explorer</div>
                    <div className="mt-1 font-mono text-xs break-all">{verifyResult.explorerUrl}</div>
                  </div>
                  <a
                    href={verifyResult.explorerUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="h-10 px-4 rounded-lg bg-white border border-gray-200 text-gray-900 font-medium hover:bg-gray-50 inline-flex items-center gap-2"
                  >
                    Open <ExternalLink size={16} />
                  </a>
                </div>
              )}

              {verifyResult?.receipt && (
                <div className="mt-4 rounded-lg border border-gray-200 bg-white p-4">
                  <div className="text-xs text-gray-500 uppercase tracking-widest font-bold">Receipt (RPC)</div>
                  <pre className="mt-2 text-xs overflow-auto bg-gray-50 border border-gray-200 rounded-lg p-3">
                    {JSON.stringify(verifyResult.receipt, null, 2)}
                  </pre>
                </div>
              )}

              <div className="mt-6 flex items-center justify-between gap-4">
                <div className="text-xs text-gray-600">
                  {stepDone.verify ? (
                    <span className="inline-flex items-center gap-2 text-black bg-white border-[3px] border-black px-3 py-2 font-bold shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
                      <CheckCircle size={16} /> Step complete (verified on Arc)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-2 text-gray-700 bg-gray-50 border border-gray-200 px-3 py-2 rounded-lg font-medium">
                      Verify a tx hash to complete this step
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setActive('modules')}
                  disabled={!stepDone.verify}
                  className="h-11 px-4 rounded-lg bg-gray-900 text-white font-medium hover:bg-gray-800 disabled:opacity-50 inline-flex items-center gap-2"
                >
                  Continue to Optional Modules <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}

          {/* Optional modules */}
          {active === 'modules' && (
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 space-y-6">
              <div>
                <div className="text-lg font-bold text-gray-900">Optional Modules</div>
                <div className="text-sm text-gray-500 mt-1">x402 has a working test endpoint; Gateway/CCTP are docs links.</div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="rounded-xl border border-gray-200 bg-gray-50 p-5">
                  <div className="text-sm font-bold text-gray-900">Circle Gateway</div>
                  <div className="text-xs text-gray-600 mt-1">Unified USDC balance crosschain (may require early access).</div>
                  <a
                    className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-black hover:underline"
                    href="https://developers.circle.com/gateway"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Read Gateway docs <ExternalLink size={16} />
                  </a>
                </div>

                <div className="rounded-xl border border-gray-200 bg-gray-50 p-5">
                  <div className="text-sm font-bold text-gray-900">Bridge Kit / CCTP</div>
                  <div className="text-xs text-gray-600 mt-1">Burn/mint native USDC across chains (Arc supported on testnet).</div>
                  <a
                    className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-black hover:underline"
                    href="https://developers.circle.com/cctp"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Read CCTP docs <ExternalLink size={16} />
                  </a>
                </div>

                <div className="rounded-xl border border-gray-200 bg-gray-50 p-5">
                  <div className="text-sm font-bold text-gray-900">x402 (paywall demo)</div>
                  <div className="text-xs text-gray-600 mt-1">402 + PAYMENT-REQUIRED, then retry with PAYMENT-SIGNATURE (txHash).</div>
                  <div className="mt-4 flex gap-2">
                    <button
                      onClick={loadX402Config}
                      className="h-10 px-3 rounded-lg bg-white border border-gray-200 text-gray-900 text-sm font-medium hover:bg-gray-50"
                    >
                      Load config
                    </button>
                    <button onClick={() => requestX402()} className="h-10 px-3 rounded-lg bg-gray-900 text-white text-sm font-medium hover:bg-gray-800">
                      Request (expect 402)
                    </button>
                  </div>

                  {x402Config && (
                    <div className="mt-3 text-xs text-gray-700">
                      <div className="text-gray-500 uppercase tracking-widest font-bold text-[10px]">Pay To</div>
                      <div className="font-mono break-all">{x402Config.payTo || 'Set WEB3LAB_X402_PAYTO in API env'}</div>
                    </div>
                  )}

                  {x402PaymentRequired && (
                    <div className="mt-3 text-xs text-gray-700">
                      <div className="text-gray-500 uppercase tracking-widest font-bold text-[10px]">PAYMENT-REQUIRED</div>
                      <pre className="mt-2 text-xs overflow-auto bg-white border border-gray-200 rounded-lg p-3">
                        {JSON.stringify(x402PaymentRequired, null, 2)}
                      </pre>
                    </div>
                  )}

                  <div className="mt-3 flex gap-2">
                    <input
                      value={x402TxHash}
                      onChange={(e) => setX402TxHash(e.target.value)}
                      className="h-10 flex-1 px-3 border border-gray-200 rounded-lg font-mono text-xs"
                      placeholder="txHash to use as PAYMENT-SIGNATURE"
                    />
                    <button
                      onClick={() => requestX402(x402TxHash)}
                      disabled={!x402TxHash}
                      className="h-10 px-3 border-[3px] border-black bg-black text-yellow-300 text-sm font-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[-1px] hover:translate-y-[-1px] disabled:opacity-60"
                    >
                      Retry
                    </button>
                  </div>

                  {(x402Status !== null || x402Response) && (
                    <div className="mt-3 text-xs text-gray-700">
                      <div className="text-gray-500 uppercase tracking-widest font-bold text-[10px]">Response</div>
                      <div className="mt-1">HTTP {x402Status}</div>
                      {x402Response && (
                        <pre className="mt-2 text-xs overflow-auto bg-white border border-gray-200 rounded-lg p-3">{JSON.stringify(x402Response, null, 2)}</pre>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

