'use client';

import { useEffect, useMemo, useState } from 'react';
import { apiGet } from '../lib/api';
import { CreditCard, ExternalLink, ReceiptText } from 'lucide-react';
import { cn } from '../lib/cn';
import { Page } from '../components/ui';
import { getSession } from '../lib/authSession';

type Job = {
  id: string;
  cost: number;
  currency: string;
  txHash: string;
  createdAt: string;
  receipt?: any;
  productName: string;
};

type TestPayerBalance = {
  ok: boolean;
  blockchain: string;
  testPayerAddress: string;
  payTo: string | null;
  usdc: { amount: string; symbol: string; tokenId: string | null; decimals: number };
};

export default function BillingPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [sessionMode, setSessionMode] = useState<'test' | 'web3'>('test');
  const [testPayer, setTestPayer] = useState<TestPayerBalance | null>(null);
  const [loadingBalance, setLoadingBalance] = useState(false);
  const [balanceError, setBalanceError] = useState<string>('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    apiGet<{ items: Job[] }>('/api/jobs')
      .then((data) => {
        if (!cancelled) setJobs(data.items || []);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const s = getSession();
    if (s?.mode === 'web3') setSessionMode('web3');
    else setSessionMode('test');
  }, []);

  const loadTestPayerBalance = async () => {
    setBalanceError('');
    setLoadingBalance(true);
    try {
      const data = await apiGet<TestPayerBalance>('/api/web3-lab/test-payer/balance');
      setTestPayer(data);
    } catch (e) {
      setBalanceError(e instanceof Error ? e.message : 'Failed to load balance');
    } finally {
      setLoadingBalance(false);
    }
  };

  useEffect(() => {
    if (sessionMode !== 'test') return;
    void loadTestPayerBalance();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionMode]);

  const totals = useMemo(() => {
    const total = jobs.reduce((sum, j) => sum + (j.cost || 0), 0);
    const count = jobs.length;
    return { total, count };
  }, [jobs]);

  return (
    <Page>
      <div className="max-w-7xl mx-auto space-y-4 md:space-y-5">
        {/* Header */}
        <div className="space-y-1">
          <h1 className="text-3xl font-black text-black">Billing & Wallet</h1>
          <p className="text-gray-700 font-medium text-sm">USDC spend and generation receipts.</p>
        </div>

        {sessionMode === 'test' && (
          <div className="rounded-lg border-4 border-black bg-white shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] overflow-hidden">
            <div className="px-4 py-3 bg-yellow-300 border-b-4 border-black">
              <div className="text-sm font-black text-black">TEST PAYER BALANCE</div>
              <div className="text-xs font-bold text-black/70">Sponsored wallet used in Test mode (Arc testnet).</div>
            </div>
            <div className="p-4 space-y-3">
              <div className="flex items-end justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-3xl font-black text-black tabular-nums">
                    {testPayer?.usdc?.amount ? Number(testPayer.usdc.amount).toFixed(6) : '—'} {testPayer?.usdc?.symbol || 'USDC'}
                  </div>
                  <div className="text-xs text-gray-700 font-bold mt-1">
                    Test payer:{' '}
                    <span className="font-mono">
                      {testPayer?.testPayerAddress ? `${testPayer.testPayerAddress.slice(0, 10)}…` : '—'}
                    </span>
                    {testPayer?.testPayerAddress && (
                      <>
                        {' '}
                        <a
                          href={`https://testnet.arcscan.app/address/${testPayer.testPayerAddress}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-black hover:underline"
                        >
                          View <ExternalLink size={14} />
                        </a>
                      </>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={loadTestPayerBalance}
                  disabled={loadingBalance}
                  className="inline-flex items-center justify-center px-4 py-2 text-sm border-[3px] border-black bg-white font-black text-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all disabled:opacity-60"
                >
                  {loadingBalance ? 'Refreshing…' : 'Refresh'}
                </button>
              </div>
              {balanceError && (
                <div className="text-sm font-bold text-black bg-pink-100 border-[3px] border-black p-3 shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
                  {balanceError}
                </div>
              )}
              {testPayer?.payTo && (
                <div className="text-xs text-gray-700 font-bold">
                  Merchant receiver: <span className="font-mono">{testPayer.payTo.slice(0, 10)}…</span>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            { title: 'TOTAL SPEND', value: `${totals.total.toFixed(2)} USDC`, icon: CreditCard, subtitle: `Across ${totals.count} jobs` },
            { title: 'RECEIPTS', value: String(jobs.filter((j) => !!j.receipt).length), icon: ReceiptText, subtitle: 'Receipts issued' },
          ].map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.title} className="bg-white border-4 border-black p-4 shadow-[5px_5px_0px_0px_rgba(0,0,0,1)]">
                <div className="inline-flex items-center gap-2 px-3 py-2 border-[3px] border-black bg-yellow-300 font-black text-xs shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
                  <Icon size={16} />
                  {s.title}
                </div>
                <div className="mt-3 text-2xl font-black text-black tabular-nums">{s.value}</div>
                <div className="mt-1 text-sm font-medium text-gray-700">{s.subtitle}</div>
              </div>
            );
          })}
        </div>

        <div className="rounded-lg border-4 border-black bg-white shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] overflow-hidden">
          <div className="px-4 py-3 bg-yellow-300 border-b-4 border-black">
            <div className="text-sm font-black text-black">RECEIPTS</div>
            <div className="text-xs font-bold text-black/70">Job receipts and corresponding tx hashes.</div>
          </div>

          <div className="divide-y-4 divide-black">
            {loading && <div className="px-4 py-6 text-sm font-bold text-gray-700">Loading...</div>}
            {!loading && jobs.length === 0 && <div className="px-4 py-10 text-sm font-bold text-gray-700">No receipts yet.</div>}
            {jobs.slice(0, 20).map((j) => (
              <div key={j.id} className="px-4 py-4 flex items-start justify-between gap-6 hover:bg-pink-100 transition-colors">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-black truncate">{j.productName}</div>
                  <div className="text-[11px] font-mono text-gray-700 font-bold truncate">{j.id}</div>
                  <div className="text-xs text-gray-700 font-medium mt-1">{new Date(j.createdAt).toLocaleString()}</div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-black text-black tabular-nums">
                    {j.cost.toFixed(2)} {j.currency}
                  </div>
                  {j.txHash ? (
                    <a
                      href={`https://testnet.arcscan.app/tx/${j.txHash}`}
                      target="_blank"
                      rel="noreferrer"
                      className={cn(
                        'inline-flex items-center justify-end gap-1 font-mono text-xs text-black hover:underline truncate max-w-[260px]',
                        'font-bold'
                      )}
                      title={j.txHash}
                    >
                      {j.txHash.slice(0, 10)}… <ExternalLink size={14} />
                    </a>
                  ) : (
                    <div className="font-mono text-xs text-gray-700 font-bold truncate max-w-[260px]">—</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Page>
  );
}


