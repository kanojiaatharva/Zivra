'use client';

import { useMemo, useState } from 'react';

type ExecuteResult = {
  type?: string;
  status?: string;
  txHash?: string;
  message?: string;
};

const clean = (s: string) => String(s ?? '').trim();

export function ChallengeExecutor({
  appId,
  userToken,
  encryptionKey,
  challengeId,
  onComplete,
}: {
  appId: string;
  userToken: string;
  encryptionKey: string;
  challengeId: string;
  onComplete?: (result: ExecuteResult) => void;
}) {
  const [running, setRunning] = useState(false);
  const [last, setLast] = useState<ExecuteResult | null>(null);
  const canRun = useMemo(() => {
    return Boolean(clean(appId) && clean(userToken) && clean(encryptionKey) && clean(challengeId));
  }, [appId, userToken, encryptionKey, challengeId]);

  const run = async () => {
    setLast(null);
    setRunning(true);
    try {
      const appIdClean = clean(appId);
      const userTokenClean = clean(userToken);
      const encryptionKeyClean = clean(encryptionKey);
      const challengeIdClean = clean(challengeId);

      const mod = await import('@circle-fin/w3s-pw-web-sdk');
      const W3SSdk = (mod as any).W3SSdk ?? (mod as any).default ?? (mod as any);

      // SDK v1.1.11 constructor expects Configs directly (not wrapped in { configs: ... })
      const sdk = new W3SSdk({
        appSettings: { appId: appIdClean },
        authentication: { userToken: userTokenClean, encryptionKey: encryptionKeyClean },
      });

      await new Promise<void>((resolve, reject) => {
        sdk.execute(challengeIdClean, (error: any, result: any) => {
          if (error) {
            reject(new Error(error?.message ?? 'Challenge failed'));
            return;
          }
          const out: ExecuteResult = {
            type: result?.type,
            status: result?.status,
            txHash: result?.txHash,
          };
          setLast(out);
          onComplete?.(out);
          resolve();
        });
      });
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Execute failed';
      const extraHint =
        /invalid credentials/i.test(msg) || /apolloerror/i.test(msg)
          ? ' Your Circle session likely expired. Go back to Step 1 → Login (Google) to refresh userToken/encryptionKey, then retry.'
          : '';
      const out: ExecuteResult = { message: `${msg}${extraHint}` };
      setLast(out);
      onComplete?.(out);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="border-4 border-black bg-white p-4 shadow-[5px_5px_0px_0px_rgba(0,0,0,1)]">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="text-sm font-black text-black">Execute Challenge</div>
          <div className="mt-1 font-mono text-xs text-gray-700 font-bold break-all">{challengeId}</div>
        </div>
        <button
          type="button"
          disabled={!canRun || running}
          onClick={run}
          className="h-10 px-4 border-[3px] border-black bg-black text-yellow-300 text-sm font-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[-1px] hover:translate-y-[-1px] disabled:opacity-50"
        >
          {running ? 'Executing…' : 'Execute'}
        </button>
      </div>

      {last && (
        <div className="mt-3 text-xs text-gray-700 font-bold">
          {last.message ? (
            <div className="text-black">{last.message}</div>
          ) : (
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              <div>
                <span className="text-gray-500">type</span> <span className="font-mono">{last.type ?? '—'}</span>
              </div>
              <div>
                <span className="text-gray-500">status</span>{' '}
                <span className="font-mono">{last.status ?? '—'}</span>
              </div>
              {last.txHash && (
                <div className="w-full">
                  <span className="text-gray-500">txHash</span>{' '}
                  <span className="font-mono break-all">{last.txHash}</span>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

