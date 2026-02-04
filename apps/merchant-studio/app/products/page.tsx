'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { apiGet } from '../lib/api';
import { Search } from 'lucide-react';
import { cn } from '../lib/cn';
import { Page } from '../components/ui';

type Product = {
  id: string;
  name: string;
  category: string;
  price: number;
  currency: string;
  published: boolean;
  assets?: { glb?: string; video?: string; poster?: string };
  images: string[];
  updatedAt: string;
};

function ThumbStack({ images }: { images: string[] }) {
  const list = (images ?? []).filter(Boolean).slice(0, 4);
  if (!list.length) return <span className="text-sm font-bold text-gray-700">—</span>;
  return (
    <div className="flex -space-x-2">
      {list.map((src, idx) => (
        <div key={`${src}-${idx}`} className="relative">
          <img
            src={src}
            alt={`img-${idx + 1}`}
            className={cn(
              'size-7 rounded-full border-[3px] border-black object-cover shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] bg-amber-50',
              idx === 0 ? 'z-40' : idx === 1 ? 'z-30' : idx === 2 ? 'z-20' : 'z-10'
            )}
          />
        </div>
      ))}
    </div>
  );
}

export default function ProductsPage() {
  const [items, setItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    apiGet<{ items: Product[] }>('/api/products')
      .then((data) => {
        if (!cancelled) setItems(data.items || []);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return items;
    return items.filter((p) => p.name.toLowerCase().includes(query));
  }, [items, q]);

  return (
    <Page>
      <div className="max-w-7xl mx-auto space-y-4 md:space-y-5">
        {/* Header */}
        <div className="space-y-1">
          <h1 className="text-3xl font-black text-black">Products</h1>
          <p className="text-gray-700 font-medium text-sm">Catalog synced to the storefront.</p>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-gray-600" />
            <input
              placeholder="Search products..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm border-[3px] border-black bg-white shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] focus:shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] transition-all font-bold outline-none"
            />
          </div>

          <Link
            href="/create"
            className="inline-flex items-center justify-center px-4 py-2 text-sm border-[3px] border-black bg-white font-black text-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all"
          >
            New Generation
          </Link>
        </div>

        {/* Table */}
        <div className="rounded-lg border-4 border-black bg-white shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-yellow-300 border-b-4 border-black">
                <tr>
                  <th className="text-left py-3 px-4 text-xs font-black text-black uppercase">Product</th>
                  <th className="text-left py-3 px-4 text-xs font-black text-black uppercase">Category</th>
                  <th className="text-left py-3 px-4 text-xs font-black text-black uppercase">Price</th>
                  <th className="text-left py-3 px-4 text-xs font-black text-black uppercase">Published</th>
                  <th className="text-left py-3 px-4 text-xs font-black text-black uppercase">Assets</th>
                  <th className="text-right py-3 px-4 text-xs font-black text-black uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y-4 divide-black">
                {loading && (
                  <tr>
                    <td className="py-6 px-4 text-sm font-bold text-gray-700" colSpan={6}>
                      Loading products...
                    </td>
                  </tr>
                )}

                {!loading && filtered.length === 0 && (
                  <tr>
                    <td className="py-10 px-4 text-sm font-bold text-gray-700" colSpan={6}>
                      No products yet. Create a generation job to publish your first product.
                    </td>
                  </tr>
                )}

                {filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-pink-100 transition-colors">
                    <td className="py-3 px-4">
                      <div className="space-y-1">
                        <div className="text-sm font-semibold text-black">{p.name || 'Untitled product'}</div>
                        <div className="text-[11px] text-gray-700 font-bold font-mono">{p.id}</div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-sm font-bold text-gray-700">{p.category}</td>
                    <td className="py-3 px-4 text-sm font-black text-black tabular-nums">
                      {p.price.toFixed(2)} {p.currency}
                    </td>
                    <td className="py-3 px-4">
                      <div
                        className={cn(
                          'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]',
                          p.published ? 'bg-yellow-300 text-black' : 'bg-white text-black'
                        )}
                      >
                        {p.published ? 'Published' : 'Draft'}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <ThumbStack images={p.images} />
                        {p.assets?.video ? (
                          <span className="text-[10px] font-black uppercase tracking-widest text-black/60">Video</span>
                        ) : (
                          <span className="text-[10px] font-black uppercase tracking-widest text-black/40">No video</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Link
                        href={`/products/${p.id}`}
                        className="inline-flex items-center justify-center px-3 py-1.5 text-xs border-[3px] border-black bg-white font-black text-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all"
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Page>
  );
}


