'use client';

import { useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { FlaskConical, Sparkles } from 'lucide-react';
import { cn } from '../../lib/cn';
import { Page } from '../../components/ui';
import { AiTestPanel } from './AiTestPanel';
import { Web3LabPanel } from './Web3LabPanel';

type Tab = 'ai' | 'web3';

function normalizeTab(value: string | null): Tab {
  if (value === 'web3') return 'web3';
  return 'ai';
}

export function WebLabClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const tabFromUrl = useMemo(() => normalizeTab(searchParams.get('tab')), [searchParams]);
  const [tab, setTab] = useState<Tab>(tabFromUrl);

  useEffect(() => {
    setTab(tabFromUrl);
  }, [tabFromUrl]);

  const setTabAndUrl = (next: Tab) => {
    setTab(next);
    const params = new URLSearchParams(searchParams.toString());
    params.set('tab', next);
    router.replace(`${pathname}?${params.toString()}`);
  };

  return (
    <Page>
      <div className="max-w-7xl mx-auto space-y-4 md:space-y-5">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <div className="inline-flex items-center justify-center size-10 border-[3px] border-black bg-yellow-300 shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
              <FlaskConical className="h-5 w-5 text-black" />
            </div>
            <div className="min-w-0">
              <h1 className="text-3xl font-black text-black">Testing</h1>
              <p className="text-gray-700 font-medium text-sm">
                AI pipeline + Web3 test tools in one place.
              </p>
            </div>
          </div>
        </div>

        {/* Tab bar */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTabAndUrl('ai')}
            className={cn(
              'inline-flex items-center gap-2 h-10 px-4 border-[3px] border-black font-black text-xs uppercase tracking-widest transition-all',
              'shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[-1px] hover:translate-y-[-1px]',
              tab === 'ai' ? 'bg-yellow-300 text-black' : 'bg-white text-black hover:bg-pink-100'
            )}
          >
            <Sparkles className="h-4 w-4" /> AI PIPELINE
          </button>

          <button
            type="button"
            onClick={() => setTabAndUrl('web3')}
            className={cn(
              'inline-flex items-center gap-2 h-10 px-4 border-[3px] border-black font-black text-xs uppercase tracking-widest transition-all',
              'shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[-1px] hover:translate-y-[-1px]',
              tab === 'web3' ? 'bg-yellow-300 text-black' : 'bg-white text-black hover:bg-pink-100'
            )}
          >
            <FlaskConical className="h-4 w-4" /> WEB3
          </button>
        </div>

        {/* Content */}
        <div className="pt-2">
          {tab === 'ai' ? <AiTestPanel /> : <Web3LabPanel />}
        </div>
      </div>
    </Page>
  );
}

