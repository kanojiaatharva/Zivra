'use client';

import { useEffect, useState } from 'react';
import { apiGet, apiPostJson } from '../lib/api';
import { Shield, Wallet } from 'lucide-react';
import { Button, Input, Page } from '../components/ui';

type Policy = {
  dailyBudget: number;
  spentToday: number;
  currency: string;
};

export default function SettingsPage() {
  const [policy, setPolicy] = useState<Policy | null>(null);
  const [dailyBudget, setDailyBudget] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    apiGet<Policy>('/api/agent/policy')
      .then((p) => {
        if (cancelled) return;
        setPolicy(p);
        setDailyBudget(String(p.dailyBudget));
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Failed to load policy');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const save = async () => {
    setError(null);
    setSaving(true);
    try {
      const next = await apiPostJson<Policy>('/api/agent/policy', { dailyBudget: Number(dailyBudget) });
      setPolicy(next);
      setDailyBudget(String(next.dailyBudget));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Page>
      <div className="max-w-7xl mx-auto space-y-4 md:space-y-5">
        {/* Header */}
        <div className="space-y-1">
          <h1 className="text-3xl font-black text-black">Settings</h1>
          <p className="text-gray-700 font-medium text-sm">Agent policies and spend guardrails.</p>
        </div>

        {loading && <div className="text-sm font-bold text-gray-700">Loading settings...</div>}

        {error && (
          <div className="bg-pink-100 border-[3px] border-black text-black p-4 text-sm font-bold shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
            {error}
          </div>
        )}

        {policy && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-lg border-4 border-black bg-white shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] overflow-hidden">
              <div className="px-4 py-3 bg-yellow-300 border-b-4 border-black">
                <div className="text-sm font-black text-black">AGENT GUARDRAILS</div>
                <div className="text-xs font-bold text-black/70">Control daily spend for automatic generation.</div>
              </div>
              <div className="p-4 space-y-3">
                <div className="flex items-center gap-2 text-black font-black text-sm">
                  <Shield size={18} /> Daily Budget
                </div>
                <label className="block text-xs font-black tracking-widest uppercase text-black/60">Budget (USDC)</label>
                <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
                  <div className="w-56 max-w-full">
                    <Input value={dailyBudget} onChange={(e) => setDailyBudget(e.target.value)} inputMode="decimal" />
                  </div>
                  <Button onClick={save} disabled={saving}>
                    {saving ? 'Saving…' : 'Save'}
                  </Button>
                </div>
                <p className="text-xs text-gray-700 font-medium">
                  The merchant agent blocks auto-generation when spend exceeds the daily cap.
                </p>
              </div>
            </div>

            <div className="rounded-lg border-4 border-black bg-white shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] overflow-hidden">
              <div className="px-4 py-3 bg-yellow-300 border-b-4 border-black">
                <div className="text-sm font-black text-black">SPEND TODAY</div>
                <div className="text-xs font-bold text-black/70">Tracks current spend against your daily cap.</div>
              </div>
              <div className="p-4 space-y-3">
                <div className="flex items-center gap-2 text-black font-black text-sm">
                  <Wallet size={18} /> Spend
                </div>
                <div className="text-3xl font-black text-black tabular-nums">
                  {policy.spentToday.toFixed(2)} {policy.currency}
                </div>
                <div className="text-sm text-gray-700 font-medium tabular-nums">
                  Budget: {policy.dailyBudget.toFixed(2)} {policy.currency}
                </div>

                <div className="mt-2 border-[3px] border-black bg-white shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] overflow-hidden">
                  <div
                    className="h-3 bg-black"
                    style={{ width: `${Math.min(100, (policy.spentToday / policy.dailyBudget) * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </Page>
  );
}


