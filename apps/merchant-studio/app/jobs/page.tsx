'use client';

import Link from 'next/link';
import React, { useEffect, useMemo, useState } from 'react';
import { apiGet } from '../lib/api';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MoreVertical,
  Search,
  Filter,
  ChevronDown,
  Package,
  Clock,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { cn } from '../lib/cn';
import { Page } from '../components/ui';
import { getActiveGenerationJob } from '../lib/jobTracking';

type Job = {
  id: string;
  productId: string;
  productName: string;
  status: 'processing' | 'completed' | 'failed';
  cost: number;
  currency: string;
  txHash: string;
  createdAt: string;
  triggeredBy: 'Agent' | 'User';
  files?: string[];
};

// AnimatedTooltip Component (tiny image previews)
interface AnimatedTooltipProps {
  items: Array<{
    id: number;
    name: string;
    image: string;
  }>;
}

const AnimatedTooltip: React.FC<AnimatedTooltipProps> = ({ items }) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  return (
    <div className="flex -space-x-2">
      {items.map((item, idx) => (
        <div
          key={item.id}
          className="relative group"
          onMouseEnter={() => setHoveredIndex(idx)}
          onMouseLeave={() => setHoveredIndex(null)}
        >
          <div className="relative">
            <img
              src={item.image}
              alt={item.name}
              className={cn(
                'size-7 rounded-full border-[3px] border-black object-cover transition-all duration-200 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]',
                hoveredIndex === idx ? 'z-30 scale-110 shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]' : 'z-10'
              )}
            />
            <AnimatePresence>
              {hoveredIndex === idx && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  transition={{ duration: 0.15 }}
                  className="absolute -top-12 left-1/2 -translate-x-1/2 z-50"
                >
                  <div className="bg-yellow-300 text-black border-[3px] border-black rounded-md px-2.5 py-1 text-[11px] font-bold shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] whitespace-nowrap">
                    {item.name}
                    <div className="absolute left-1/2 -translate-x-1/2 top-full w-2 h-2 bg-yellow-300 border-r-2 border-b-2 border-black rotate-45 -mt-1" />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      ))}
    </div>
  );
};

const statusConfig: Record<
  Job['status'],
  { label: string; icon: React.ComponentType<{ className?: string }>; className: string }
> = {
  processing: { label: 'Processing', icon: Clock, className: 'bg-yellow-400 text-black' },
  completed: { label: 'Completed', icon: CheckCircle2, className: 'bg-blue-400 text-black' },
  failed: { label: 'Failed', icon: XCircle, className: 'bg-red-400 text-black' },
};

export default function JobsPage() {
  const [items, setItems] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeJobId, setActiveJobId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<'all' | Job['status']>('all');
  const [filterOpen, setFilterOpen] = useState(false);
  const [rowMenuOpen, setRowMenuOpen] = useState<string>('');

  const fetchJobs = async () => {
    const data = await apiGet<{ items: Job[] }>('/api/jobs');
    setItems(data.items || []);
  };

  useEffect(() => {
    const active = getActiveGenerationJob();
    setActiveJobId(active?.jobId ?? '');

    const onStorage = (e: StorageEvent) => {
      if (e.key !== 'ms_active_generation_job') return;
      const next = getActiveGenerationJob();
      setActiveJobId(next?.jobId ?? '');
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchJobs()
      .catch(() => {
        // ignore
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    // Poll every 5s while any job is processing.
    if (loading) return;
    const hasProcessing = items.some((j) => j.status === 'processing');
    if (!hasProcessing) return;

    let cancelled = false;
    const id = window.setInterval(() => {
      fetchJobs().catch(() => {
        // ignore
      });
      if (cancelled) window.clearInterval(id);
    }, 5000);

    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, loading]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((job) => {
      const matchesSearch =
        !q ||
        job.productName.toLowerCase().includes(q) ||
        job.id.toLowerCase().includes(q) ||
        (job.txHash || '').toLowerCase().includes(q);
      const matchesStatus = selectedStatus === 'all' || job.status === selectedStatus;
      return matchesSearch && matchesStatus;
    });
  }, [items, searchQuery, selectedStatus]);

  const previewItemsForJob = (job: Job) => {
    const urls = Array.isArray(job.files) ? job.files.filter((x) => typeof x === 'string' && x.trim()) : [];
    return urls.slice(0, 3).map((url, idx) => ({
      id: idx + 1,
      name: idx === 0 ? 'Front' : idx === 1 ? 'Back' : `Image ${idx + 1}`,
      image: url,
    }));
  };

  return (
    <Page>
      <div className="w-full">
        <div className="max-w-7xl mx-auto space-y-4 md:space-y-5">
          {/* Header */}
          <div className="space-y-1">
            <h1 className="text-3xl font-black text-black">Jobs</h1>
            <p className="text-gray-700 font-medium text-sm">Manage and track all generation jobs in one place</p>
          </div>

          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-gray-600" />
              <input
                placeholder="Search product name, job id, tx hash..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 text-sm border-[3px] border-black bg-white shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] focus:shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] transition-all font-bold outline-none"
              />
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => setFilterOpen((v) => !v)}
                className="flex items-center gap-2 text-sm border-[3px] border-black bg-white shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all font-bold px-4 py-2"
              >
                <Filter className="size-4" />
                Filter
                <ChevronDown className="size-4" />
              </button>

              {filterOpen && (
                <div className="absolute right-0 mt-2 z-50 w-44 bg-white border-[3px] border-black shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] overflow-hidden">
                  {(['all', 'processing', 'completed', 'failed'] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        setSelectedStatus(s);
                        setFilterOpen(false);
                      }}
                      className={cn(
                        'w-full text-left px-4 py-2 text-sm font-bold hover:bg-pink-100 border-b-2 border-black last:border-b-0',
                        selectedStatus === s ? 'bg-yellow-300' : 'bg-white'
                      )}
                    >
                      {s === 'all' ? 'All Status' : statusConfig[s].label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Desktop Table */}
          <div className="hidden lg:block rounded-lg border-4 border-black bg-white shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-yellow-300 border-b-4 border-black">
                  <tr>
                    <th className="text-left py-3 px-4 text-xs font-black text-black uppercase">Product</th>
                    <th className="text-left py-3 px-4 text-xs font-black text-black uppercase">Status</th>
                    <th className="text-left py-3 px-4 text-xs font-black text-black uppercase">Images</th>
                    <th className="text-left py-3 px-4 text-xs font-black text-black uppercase">Cost</th>
                    <th className="text-left py-3 px-4 text-xs font-black text-black uppercase">Tx</th>
                    <th className="text-right py-3 px-4 text-xs font-black text-black uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y-4 divide-black">
                  {loading && (
                    <tr>
                      <td className="py-6 px-4 text-sm font-bold text-gray-700" colSpan={6}>
                        Loading jobs...
                      </td>
                    </tr>
                  )}

                  {!loading && filtered.length === 0 && (
                    <tr>
                      <td className="py-10 px-4 text-sm font-bold text-gray-700" colSpan={6}>
                        No jobs found.
                      </td>
                    </tr>
                  )}

                  {!loading &&
                    filtered.map((job) => {
                      const StatusIcon = statusConfig[job.status].icon;
                      const preview = previewItemsForJob(job);

                      return (
                        <motion.tr
                          key={job.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className={cn(
                            'hover:bg-pink-100 transition-colors',
                            activeJobId && job.id === activeJobId ? 'bg-pink-100/50' : ''
                          )}
                        >
                          <td className="py-3 px-4">
                            <div className="space-y-1">
                              <div className="text-sm font-semibold text-black">{job.productName || 'Untitled product'}</div>
                              <div className="text-[11px] text-gray-700 font-bold font-mono">{job.id}</div>
                            </div>
                          </td>

                          <td className="py-3 px-4">
                            <div
                              className={cn(
                                'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]',
                                statusConfig[job.status].className
                              )}
                            >
                              <StatusIcon className="size-3" />
                              {statusConfig[job.status].label}
                              {activeJobId && job.id === activeJobId && <span className="ml-1">(Active)</span>}
                            </div>
                          </td>

                          <td className="py-3 px-4">
                            {preview.length ? (
                              <AnimatedTooltip items={preview} />
                            ) : (
                              <span className="text-xs font-bold text-gray-600">—</span>
                            )}
                          </td>

                          <td className="py-3 px-4 text-sm font-medium text-black tabular-nums">
                            {Number(job.cost || 0).toFixed(2)} {job.currency}
                          </td>

                          <td className="py-3 px-4 font-mono text-xs text-gray-700 truncate max-w-[240px]">
                            {job.txHash ? `${job.txHash.slice(0, 10)}…${job.txHash.slice(-6)}` : '—'}
                          </td>

                          <td className="py-3 px-4 text-right">
                            <div className="relative inline-flex items-center gap-2">
                              <Link
                                href={`/jobs/${job.id}`}
                                className="inline-flex items-center justify-center px-3 py-1.5 text-xs border-[3px] border-black bg-white font-black text-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all"
                              >
                                View
                              </Link>
                              <button
                                type="button"
                                onClick={() => setRowMenuOpen((v) => (v === job.id ? '' : job.id))}
                                className="inline-flex items-center justify-center size-9 border-[3px] border-black bg-white shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all"
                                aria-label="More actions"
                              >
                                <MoreVertical className="size-4 text-black" />
                              </button>

                              {rowMenuOpen === job.id && (
                                <div className="absolute right-0 top-11 z-50 w-44 bg-white border-[3px] border-black shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] overflow-hidden">
                                  <Link
                                    href={`/jobs/${job.id}`}
                                    className="block px-4 py-2 text-sm font-bold hover:bg-pink-100 border-b-2 border-black"
                                    onClick={() => setRowMenuOpen('')}
                                  >
                                    View Details
                                  </Link>
                                  <button
                                    type="button"
                                    className="w-full text-left px-4 py-2 text-sm font-bold hover:bg-pink-100"
                                    onClick={() => setRowMenuOpen('')}
                                  >
                                    Copy Job ID
                                  </button>
                                </div>
                              )}
                            </div>
                          </td>
                        </motion.tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Cards */}
          <div className="lg:hidden space-y-3">
            {filtered.map((job) => {
              const StatusIcon = statusConfig[job.status].icon;
              const preview = previewItemsForJob(job);
              return (
                <motion.div
                  key={job.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-lg border-4 border-black bg-white shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] overflow-hidden"
                >
                  <div className="p-3 space-y-3">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 space-y-1">
                        <h3 className="font-black text-black text-sm">{job.productName || 'Untitled product'}</h3>
                        <p className="text-xs text-gray-600 font-bold font-mono">{job.id}</p>
                      </div>
                      <Link
                        href={`/jobs/${job.id}`}
                        className="inline-flex items-center justify-center px-3 py-1.5 text-xs border-[3px] border-black bg-white font-black text-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]"
                      >
                        View
                      </Link>
                    </div>

                    <div
                      className={cn(
                        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]',
                        statusConfig[job.status].className
                      )}
                    >
                      <StatusIcon className="size-3" />
                      {statusConfig[job.status].label}
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <div className="text-gray-600 text-xs mb-1 font-bold">Cost</div>
                        <div className="text-black font-black tabular-nums text-sm">
                          {Number(job.cost || 0).toFixed(2)} {job.currency}
                        </div>
                      </div>
                      <div>
                        <div className="text-gray-600 text-xs mb-1 font-bold">Tx</div>
                        <div className="text-black font-mono text-xs">
                          {job.txHash ? `${job.txHash.slice(0, 10)}…` : '—'}
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t-2 border-black">
                      <div className="text-xs text-gray-600 mb-2 font-bold">Product Images</div>
                      {preview.length ? <AnimatedTooltip items={preview} /> : <div className="text-xs font-bold text-gray-600">—</div>}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Empty State */}
          {!loading && filtered.length === 0 && (
            <div className="text-center py-12">
              <Package className="size-12 mx-auto text-gray-700 mb-4" />
              <h3 className="text-base font-black text-black mb-2">No jobs found</h3>
              <p className="text-sm text-gray-700 font-medium">Try adjusting your search or filter criteria</p>
            </div>
          )}
        </div>
      </div>
    </Page>
  );
}


