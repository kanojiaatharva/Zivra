'use client';

import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Search, ShoppingBag, ArrowLeft, SlidersHorizontal } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { apiGet } from '../../lib/api';
import Cart from '../../components/Cart';
import { useCart } from '../../components/CartContext';

export default function CategoryPage() {
  const params = useParams();
  const category = params?.slug as string;
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const cart = useCart();
  const [previewingId, setPreviewingId] = useState<string | null>(null);
  const [showVideoId, setShowVideoId] = useState<string | null>(null);
  const hoverTimerRef = useRef<number | null>(null);
  const videoElsRef = useRef<Record<string, HTMLVideoElement | null>>({});

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    apiGet<{ items: any[] }>(
      `/api/products?published=true&category=${encodeURIComponent(category)}`
    )
      .then((data) => {
        if (!cancelled) setProducts(data.items || []);
      })
      .catch(() => {
        if (!cancelled) setProducts([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [category]);

  return (
    <div className="min-h-screen bg-white text-black font-sans selection:bg-black selection:text-white">
      <Cart isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />
      
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-sm border-b border-gray-100">
        <div className="max-w-[1800px] mx-auto px-6 md:px-12 h-20 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <Link href="/" className="hover:opacity-60 transition-opacity">
              <ArrowLeft size={20} strokeWidth={1} />
            </Link>
            <Link href="/" className="text-2xl font-black tracking-tighter">ARC</Link>
          </div>
          
          <div className="hidden md:block absolute left-1/2 -translate-x-1/2 text-xs font-bold tracking-[0.2em] uppercase">
            {category} COLLECTION
          </div>

          <div className="flex items-center gap-6">
            <Link href="/search" className="hover:opacity-60 transition-opacity">
              <Search size={20} strokeWidth={1} />
            </Link>
            <button
              className="hover:opacity-60 transition-opacity relative"
              onClick={() => setIsCartOpen(true)}
            >
              <ShoppingBag size={20} strokeWidth={1} />
              {cart.itemCount > 0 && (
                <span className="absolute -top-1 -right-1 h-3 w-3 bg-red-500 text-[8px] flex items-center justify-center text-white rounded-none">
                  {cart.itemCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1800px] mx-auto px-6 md:px-12 py-12">
        {/* Filters Bar */}
        <div className="flex justify-between items-center mb-12 pb-4 border-b border-gray-100">
           <div className="text-xs font-medium text-gray-400 tracking-wide uppercase">
             {loading ? 'LOADING...' : `${products.length} ITEMS`}
           </div>
           <button className="flex items-center gap-2 text-xs font-bold tracking-widest hover:text-gray-600 transition-colors uppercase">
             <SlidersHorizontal size={14} /> Filter & Sort
           </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-y-16 gap-x-4">
          {!loading && products.length === 0 && (
            <div className="col-span-full h-96 flex flex-col items-center justify-center text-gray-400">
              <p className="text-xs tracking-widest mb-4 uppercase">No products found</p>
              <p className="text-[10px]">Try a different category.</p>
            </div>
          )}
          
          {products.map((product) => (
            <div key={product.id} className="group relative">
              <Link
                href={`/products/${product.id}`}
                className="block cursor-none-on-hover"
                onPointerEnter={(e) => {
                  if (e.pointerType !== 'mouse') return;
                  if (product.assets?.video) {
                    const el = videoElsRef.current[product.id];
                    if (el) {
                      el.preload = 'auto';
                      try {
                        el.load();
                      } catch {
                        // ignore
                      }
                    }
                  }
                  if (hoverTimerRef.current) window.clearTimeout(hoverTimerRef.current);
                  hoverTimerRef.current = window.setTimeout(() => {
                    setPreviewingId(product.id);
                    const el = videoElsRef.current[product.id];
                    if (el) {
                      try {
                        el.currentTime = 0;
                        void el.play();
                      } catch {
                        // ignore
                      }
                    }
                  }, 2000);
                }}
                onPointerLeave={(e) => {
                  if (e.pointerType !== 'mouse') return;
                  if (hoverTimerRef.current) window.clearTimeout(hoverTimerRef.current);
                  hoverTimerRef.current = null;
                  setPreviewingId((prev) => (prev === product.id ? null : prev));
                  setShowVideoId((prev) => (prev === product.id ? null : prev));
                  const el = videoElsRef.current[product.id];
                  if (el) {
                    try {
                      el.pause();
                      el.currentTime = 0;
                    } catch {
                      // ignore
                    }
                  }
                }}
              >
                <div className="aspect-[9/16] bg-[#f5f5f5] relative overflow-hidden mb-4">
                  {/* Media Content - Video underneath, Image on top for crossfade */}
                  <div className="absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-105">
                    {(() => {
                      const poster =
                        product.assets?.poster ||
                        product.images?.[0] ||
                        'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=800&q=80';
                      const shouldHideImage = showVideoId === product.id;
                      return (
                        <>
                          {/* Video layer (underneath) */}
                          {product.assets?.video && (
                            <video
                              ref={(el) => {
                                videoElsRef.current[product.id] = el;
                              }}
                              src={product.assets.video}
                              poster={poster}
                              className="absolute inset-0 w-full h-full object-cover"
                              loop
                              muted
                              playsInline
                              preload="none"
                              onPlaying={() => {
                                requestAnimationFrame(() => {
                                  setShowVideoId(product.id);
                                });
                              }}
                            />
                          )}
                          {/* Image layer (on top) - fades out to reveal video */}
                          <img
                            src={poster}
                            alt={product.name}
                            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ease-in-out ${
                              shouldHideImage ? 'opacity-0' : 'opacity-100'
                            }`}
                          />
                        </>
                      );
                    })()}
                  </div>

                  {/* AI Video Hint */}
                  <div className="absolute top-4 right-4 pointer-events-none mix-blend-difference text-white opacity-0 group-hover:opacity-100 transition-opacity duration-500">
                    {product.assets?.video && (
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 bg-white rounded-full animate-pulse"></span>
                        <span className="text-[9px] font-bold tracking-widest uppercase">Hover to play</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Info */}
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between items-start">
                    <h3 className="text-xs font-bold tracking-widest uppercase truncate pr-4 text-gray-900 group-hover:text-black transition-colors">
                      {product.name}
                    </h3>
                    <span className="text-xs font-medium tracking-wide">
                      {Number(product.price).toFixed(2)} {product.currency ?? 'USDC'}
                    </span>
                  </div>
                </div>
              </Link>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
