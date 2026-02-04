export type AuthMode = 'test' | 'web3';

export type MerchantSession = {
  mode: AuthMode;
  displayName: string;
  role: 'Merchant';
};

const SESSION_KEY = 'ms_session_v1';

function safeParse<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function getSession(): MerchantSession | null {
  if (typeof window === 'undefined') return null;
  const parsed = safeParse<MerchantSession>(window.localStorage.getItem(SESSION_KEY));
  if (!parsed) return null;
  if (parsed.mode !== 'test' && parsed.mode !== 'web3') return null;
  if (typeof parsed.displayName !== 'string' || !parsed.displayName.trim()) return null;
  return parsed;
}

export function setSession(session: MerchantSession) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function ensureDefaultTestSession() {
  if (typeof window === 'undefined') return;
  const existing = getSession();
  if (existing) return;
  setSession({ mode: 'test', displayName: 'Test Merchant', role: 'Merchant' });
}

export function switchToTestSession() {
  setSession({ mode: 'test', displayName: 'Test Merchant', role: 'Merchant' });
  // Clear web3 credentials so test mode doesn't accidentally pay.
  clearWeb3Credentials();
}

export function switchToWeb3Session(displayName = 'Merchant') {
  setSession({ mode: 'web3', displayName, role: 'Merchant' });
}

export function clearSession() {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(SESSION_KEY);
}

export function clearWeb3Credentials() {
  if (typeof window === 'undefined') return;
  const keys = [
    // Legacy keys used by Create flow
    'web3lab_circle_app_id',
    'web3lab_user_token',
    'web3lab_encryption_key',
    'web3lab_token_issued_at',
    'web3lab_google_client_id',
    'web3lab_device_id',
    'web3lab_device_token',
    'web3lab_device_encryption_key',
    'web3lab_social_provider',
    'web3lab_wallet_id',
    'web3lab_wallet_address',
    'web3lab_usdc_token_id',
  ];
  for (const k of keys) window.localStorage.removeItem(k);
}
