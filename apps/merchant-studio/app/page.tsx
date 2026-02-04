'use client';

import Link from 'next/link';
import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Package, Clock, CheckCircle2, AlertCircle, DollarSign, BarChart3 } from 'lucide-react';
import { apiGet } from './lib/api';
import { cn } from './lib/cn';
import { Page } from './components/ui';

type Job = {
  id: string;
  productName: string;
  status: 'processing' | 'completed' | 'failed';
  createdAt: string;
  cost: number;
  currency: string;
};
type JobsResp = { items: Job[]; total: number };

const statusConfig: Record<
  Job['status'],
  { label: string; icon: React.ComponentType<{ className?: string }>; className: string }
> = {
  processing: { label: 'Processing', icon: Clock, className: 'bg-yellow-400 text-black' },
  completed: { label: 'Completed', icon: CheckCircle2, className: 'bg-blue-400 text-black' },
  failed: { label: 'Failed', icon: AlertCircle, className: 'bg-red-400 text-black' },
};

export default function Dashboard() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    apiGet<JobsResp>('/api/jobs')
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

  const stats = useMemo(() => {
    const totalSpend = jobs.reduce((sum, j) => sum + (j.cost || 0), 0);
    const generated = jobs.filter((j) => j.status === 'completed').length;
    const successRate = jobs.length ? Math.round((generated / jobs.length) * 100) : 0;
    return { totalSpend, generated, successRate };
  }, [jobs]);

  return (
    <Page>
      <div className="max-w-7xl mx-auto space-y-4 md:space-y-5">
        {/* Header */}
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div className="space-y-1">
            <h1 className="text-3xl font-black text-black">Dashboard</h1>
            <p className="text-gray-700 font-medium text-sm">Overview of jobs, spend, and outputs.</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 px-4 py-2 bg-black text-yellow-300 border-4 border-black font-black text-xs shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
              <span>SPEND</span>
              <span className="tabular-nums">{stats.totalSpend.toFixed(2)}</span>
              <span>USDC</span>
            </div>
            <Link
              href="/create"
              className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm border-[3px] border-black bg-white font-black text-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all"
            >
              <Plus size={18} /> New Job
            </Link>
          </div>
        </div>

      {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { title: 'TOTAL SPEND', value: `${stats.totalSpend.toFixed(2)} USDC`, icon: DollarSign },
            { title: 'COMPLETED', value: String(stats.generated), icon: Package },
            { title: 'SUCCESS RATE', value: `${stats.successRate}%`, icon: BarChart3 },
          ].map((s) => {
            const Icon = s.icon;
            return (
              <div
                key={s.title}
                className="bg-white border-4 border-black p-4 shadow-[5px_5px_0px_0px_rgba(0,0,0,1)]"
              >
                <div className="flex items-center justify-between">
                  <div className="inline-flex items-center gap-2 px-3 py-2 border-[3px] border-black bg-yellow-300 font-black text-xs shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
                    <Icon size={16} />
                    {s.title}
                  </div>
                </div>
                <div className="mt-3 text-2xl font-black text-black tabular-nums">{s.value}</div>
                <div className="mt-1 text-sm font-medium text-gray-700">Last 20 jobs</div>
              </div>
            );
          })}
        </div>

        {/* Recent jobs */}
        <div className="rounded-lg border-4 border-black bg-white shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 bg-yellow-300 border-b-4 border-black">
            <div>
              <div className="text-sm font-black text-black">RECENT JOBS</div>
              <div className="text-xs font-bold text-black/70">Latest generation jobs and receipts.</div>
            </div>
            <Link
              href="/jobs"
              className="inline-flex items-center justify-center px-3 py-1.5 text-xs border-[3px] border-black bg-white font-black text-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all"
            >
              View all
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-yellow-300 border-b-4 border-black">
                <tr>
                  <th className="text-left py-3 px-4 text-xs font-black text-black uppercase">Job</th>
                  <th className="text-left py-3 px-4 text-xs font-black text-black uppercase">Product</th>
                  <th className="text-left py-3 px-4 text-xs font-black text-black uppercase">Status</th>
                  <th className="text-left py-3 px-4 text-xs font-black text-black uppercase">Cost</th>
                  <th className="text-right py-3 px-4 text-xs font-black text-black uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y-4 divide-black">
                {loading && (
                  <tr>
                    <td className="py-6 px-4 text-sm font-bold text-gray-700" colSpan={5}>
                      Loading...
                    </td>
                  </tr>
                )}
                {!loading && jobs.length === 0 && (
                  <tr>
                    <td className="py-10 px-4 text-sm font-bold text-gray-700" colSpan={5}>
                      No jobs yet. Create your first one.
                    </td>
                  </tr>
                )}
                {jobs.slice(0, 8).map((job) => {
                  const StatusIcon = statusConfig[job.status].icon;
                  return (
                    <tr key={job.id} className="hover:bg-pink-100 transition-colors">
                      <td className="py-3 px-4 font-mono text-xs text-gray-700">{job.id}</td>
                      <td className="py-3 px-4 text-sm font-semibold text-black">{job.productName}</td>
                      <td className="py-3 px-4">
                        <div
                          className={cn(
                            'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]',
                            statusConfig[job.status].className
                          )}
                        >
                          <StatusIcon className="size-3" />
                          {statusConfig[job.status].label}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-sm font-black text-black tabular-nums">
                        {job.cost.toFixed(2)} {job.currency}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Link
                          href={`/jobs/${job.id}`}
                          className="inline-flex items-center justify-center px-3 py-1.5 text-xs border-[3px] border-black bg-white font-black text-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all"
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Page>
  );
}
