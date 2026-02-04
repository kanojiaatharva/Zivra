'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { apiGet } from '../lib/api';
import { Check } from 'lucide-react';

export default function OrderSuccessClient({ orderId }: { orderId: string | null }) {
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    if (!orderId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    apiGet<any>(`/api/orders/${orderId}`)
      .then((o) => {
        if (!cancelled) setOrder(o);
      })
      .catch(() => {
        if (!cancelled) setOrder(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [orderId]);

  return (
    <div className="min-h-screen bg-white text-black font-sans flex flex-col selection:bg-black selection:text-white">
      <div className="flex-1 flex flex-col items-center justify-center p-6 md:p-12">
        <div className="max-w-md w-full">
          <div className="flex justify-center mb-8">
            <div className="h-16 w-16 border-2 border-black flex items-center justify-center">
              <Check size={32} strokeWidth={1} />
            </div>
          </div>
          
          <div className="text-center space-y-4 mb-12">
            <h1 className="text-3xl md:text-4xl font-black tracking-tighter uppercase leading-none">Order Confirmed</h1>
            <p className="text-sm font-light text-gray-500 uppercase tracking-widest">Thank you for your purchase</p>
          </div>

          <div className="border border-gray-200 p-8 space-y-8">
            <div>
              <p className="text-[10px] font-bold tracking-widest uppercase text-gray-400 mb-2">Order Reference</p>
              <p className="font-mono text-sm tracking-wider">{orderId ?? '—'}</p>
            </div>

            {loading && <div className="text-xs uppercase tracking-widest text-gray-400 animate-pulse">Loading order details...</div>}

            {!loading && order && (
              <>
                <div className="space-y-4">
                  <div className="flex justify-between text-sm border-b border-gray-100 pb-4">
                    <span className="font-medium">Total Paid</span>
                    <span className="font-bold">{Number(order.total).toFixed(2)} {order.currency}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Items</span>
                    <span>{order.lines?.length ?? 0}</span>
                  </div>
                </div>

                <div>
                  <p className="text-[10px] font-bold tracking-widest uppercase text-gray-400 mb-3">Shipping To</p>
                  <div className="text-sm leading-relaxed text-gray-800">
                    <p className="font-medium uppercase">{order.shipping?.fullName}</p>
                    <p>{order.shipping?.address1}</p>
                    {order.shipping?.address2 && <p>{order.shipping.address2}</p>}
                    <p>{order.shipping?.city} {order.shipping?.postalCode}</p>
                    <p className="uppercase">{order.shipping?.country}</p>
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="mt-8 grid grid-cols-2 gap-4">
            <Link 
              href="/" 
              className="h-14 bg-black text-white flex items-center justify-center text-xs font-bold tracking-[0.2em] uppercase hover:bg-gray-900 transition-colors"
            >
              Continue Shopping
            </Link>
            <Link 
              href="/search" 
              className="h-14 border border-black text-black flex items-center justify-center text-xs font-bold tracking-[0.2em] uppercase hover:bg-black hover:text-white transition-colors"
            >
              Search
            </Link>
          </div>
        </div>
      </div>
      
      <div className="p-6 text-center">
        <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-gray-400">Powered by Arc & Circle</p>
      </div>
    </div>
  );
}
