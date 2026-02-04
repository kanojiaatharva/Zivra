'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Search, ShoppingBag, Menu, ArrowRight } from 'lucide-react';
import Cart from './components/Cart';
import { apiGet } from './lib/api';
import { useCart } from './components/CartContext';

export default function Storefront() {
  const [isCartOpen, setIsCartOpen] = useState(false);
  const cart = useCart();
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [previewingId, setPreviewingId] = useState<string | null>(null);
  const [showVideoId, setShowVideoId] = useState<string | null>(null); // Only set after video is actually playing
  const hoverTimerRef = useRef<number | null>(null);
  const videoElsRef = useRef<Record<string, HTMLVideoElement | null>>({});
  const [scrolled, setScrolled] = useState(false);
  const shopRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    apiGet<{ items: any[] }>('/api/products?published=true')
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
  }, []);

  return (
    <div className="min-h-screen bg-white text-black selection:bg-black selection:text-white">
      {/* Header */}
      <header 
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ease-in-out ${
          scrolled ? 'bg-white/90 backdrop-blur-md py-4' : 'bg-transparent py-6'
        }`}
      >
        <div className="max-w-[1800px] mx-auto px-6 md:px-12 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <button className={`${scrolled ? 'text-black hover:text-gray-600' : 'text-white hover:text-white/80'} transition-colors`}>
              <Menu size={20} strokeWidth={1} />
            </button>
            <div className={['hidden md:flex items-center gap-8 text-[11px] font-bold tracking-[0.2em] uppercase', scrolled ? 'text-black' : 'text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]'].join(' ')}>
              <Link href="/category/woman" className={scrolled ? 'hover:text-gray-500 transition-colors' : 'hover:text-white/80 transition-colors'}>WOMAN</Link>
              <Link href="/category/man" className={scrolled ? 'hover:text-gray-500 transition-colors' : 'hover:text-white/80 transition-colors'}>MAN</Link>
              <Link href="/category/kids" className={scrolled ? 'hover:text-gray-500 transition-colors' : 'hover:text-white/80 transition-colors'}>KIDS</Link>
            </div>
          </div>

          {/* ARC Logo */}
          <Link 
            href="/" 
            className={`absolute left-1/2 -translate-x-1/2 text-2xl font-black tracking-tighter transition-all duration-300 ${
              scrolled ? 'text-black' : 'text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]'
            }`}
          >
            ARC
          </Link>

          <div className={`flex items-center gap-6 ${scrolled ? 'text-black' : 'text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]'}`}>
            <Link href="/search" className="hover:opacity-70 transition-opacity">
              <Search size={20} strokeWidth={1} />
            </Link>
            <button 
              className="hover:opacity-70 transition-opacity relative"
              onClick={() => setIsCartOpen(true)}
            >
              <ShoppingBag size={20} strokeWidth={1} />
              {cart.itemCount > 0 && (
                <span className="absolute -top-1 -right-1 h-3 w-3 bg-red-500 text-[8px] flex items-center justify-center text-white">
                  {cart.itemCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      <Cart isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />

      {/* Hero */}
      <section className="relative h-screen w-full flex items-end pb-24 md:pb-32">
        <div className="absolute inset-0 z-0">
          {/* YouTube background video (muted, autoplay, loop, no controls) */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <iframe
              title="Hero video"
              // Trim the last ~6s by stopping at t=54 (video ~60s), then loop.
              // Note: YouTube's `end` param can be best-effort depending on platform.
              src="https://www.youtube-nocookie.com/embed/DvDpj-4FPog?autoplay=1&mute=1&controls=0&playsinline=1&rel=0&loop=1&playlist=DvDpj-4FPog&start=0&end=54"
              allow="autoplay; encrypted-media; picture-in-picture"
              referrerPolicy="strict-origin-when-cross-origin"
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 min-w-full min-h-full w-[177.78vh] h-[56.25vw] scale-[1.18]"
            />
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent"></div>
        </div>
        
        <div className="relative z-10 w-full max-w-[1800px] mx-auto px-6 md:px-12 text-white">
          <div className="max-w-xl animate-fade-in-up">
            <p className="text-xs font-bold tracking-[0.3em] mb-4">ARC × SPRING / SUMMER 2026</p>
            <h1 className="text-5xl md:text-7xl lg:text-8xl font-black tracking-tighter leading-[0.9] mb-6">
              NEW IN<br/>ESSENTIALS
            </h1>
            <p className="text-sm text-white/90 tracking-wide mb-8 font-light">
              AI-generated fashion meets Web3 commerce
            </p>
            <button
              type="button"
              onClick={() => shopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
              className="bg-white text-black px-10 py-4 text-xs font-bold tracking-[0.2em] hover:bg-black hover:text-white transition-colors duration-300 flex items-center gap-4 group"
            >
              DISCOVER
              <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </div>
      </section>

      {/* Product Grid */}
      <main ref={(el) => { shopRef.current = el; }} className="max-w-[1800px] mx-auto px-4 md:px-8 py-24 md:py-32">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 gap-4">
           <div>
             <h2 className="text-sm font-bold tracking-[0.2em] mb-2 text-gray-400">SHOP</h2>
             <p className="text-3xl md:text-4xl font-light tracking-tight">Latest Arrivals</p>
           </div>
           <div className="flex gap-8 text-[11px] font-bold tracking-[0.1em] border-b border-gray-200 pb-2">
             <button className="text-black">VIEW ALL</button>
             <button className="text-gray-400 hover:text-black transition-colors">CLOTHING</button>
             <button className="text-gray-400 hover:text-black transition-colors">ACCESSORIES</button>
           </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-y-16 gap-x-4">
          {loading && (
            <div className="col-span-full h-96 flex items-center justify-center text-xs tracking-widest text-gray-400">
              LOADING COLLECTION...
            </div>
          )}
          {!loading && products.length === 0 && (
            <div className="col-span-full h-96 flex flex-col items-center justify-center text-gray-400">
              <p className="text-xs tracking-widest mb-4">NO PRODUCTS FOUND</p>
              <p className="text-[10px]">Please create a job in the Merchant Studio.</p>
            </div>
          )}
          {products.map((product) => (
            <div key={product.id} className="group relative">
              <Link
                href={`/products/${product.id}`}
                className="block cursor-none-on-hover"
                onPointerEnter={(e) => {
                  // Hover-only preview (mouse). Keep touch behavior as normal navigation.
                  if (e.pointerType !== 'mouse') return;
                  // Start preloading video immediately on hover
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
                        // ignore autoplay rejections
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
                <div className="aspect-[9/16] bg-[#f5f5f5] relative overflow-hidden mb-6">
                  {/* Media Content - Video underneath, Image on top for crossfade */}
                  <div className="absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-105">
                    {(() => {
                      const poster =
                        product.assets?.poster ||
                        product.images?.[0] ||
                        'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=800&q=80';
                      // Only fade image out AFTER video is actually playing frames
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
                                // Video is actually rendering frames now - safe to fade out image
                                // Use requestAnimationFrame to ensure at least one frame painted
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

                  {/* Size Overlay on Hover */}
                  <div className="absolute inset-x-0 bottom-0 p-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <div className="bg-white py-2 px-4 flex justify-center gap-4 text-[10px] font-bold tracking-widest shadow-sm">
                      {['S', 'M', 'L', 'XL'].map(s => (
                        <span key={s} className="hover:text-gray-500 cursor-pointer">{s}</span>
                      ))}
                    </div>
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
                  <p className="text-[10px] text-gray-400 tracking-wide uppercase">
                    {product.category || 'New Arrival'}
                  </p>
                </div>
              </Link>
            </div>
          ))}
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-[#111111] text-white py-20 px-6 md:px-12">
        <div className="max-w-[1800px] mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-20">
            <div className="space-y-6">
              <h4 className="text-xs font-bold tracking-[0.2em] mb-6 text-gray-400">NEWSLETTER</h4>
              <p className="text-sm text-gray-300 leading-relaxed">
                Subscribe to receive updates, access to exclusive deals, and more.
              </p>
              <div className="flex border-b border-gray-700 pb-2">
                <input 
                  type="email" 
                  placeholder="ENTER YOUR EMAIL" 
                  className="bg-transparent w-full outline-none text-xs tracking-widest placeholder:text-gray-600 focus:placeholder:text-gray-400 transition-colors"
                />
                <button className="text-xs font-bold tracking-widest hover:text-gray-400 transition-colors">SUBSCRIBE</button>
              </div>
            </div>
            
            <div>
              <h4 className="text-xs font-bold tracking-[0.2em] mb-6 text-gray-400">HELP</h4>
              <ul className="space-y-3 text-xs tracking-wide text-gray-300">
                <li><a href="#" className="hover:text-white hover:underline underline-offset-4 transition-all">MY ACCOUNT</a></li>
                <li><a href="#" className="hover:text-white hover:underline underline-offset-4 transition-all">SHIPPING</a></li>
                <li><a href="#" className="hover:text-white hover:underline underline-offset-4 transition-all">PAYMENT</a></li>
                <li><a href="#" className="hover:text-white hover:underline underline-offset-4 transition-all">RETURNS</a></li>
                <li><a href="#" className="hover:text-white hover:underline underline-offset-4 transition-all">FAQ</a></li>
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-bold tracking-[0.2em] mb-6 text-gray-400">FOLLOW US</h4>
              <ul className="space-y-3 text-xs tracking-wide text-gray-300">
                <li><a href="#" className="hover:text-white hover:underline underline-offset-4 transition-all">INSTAGRAM</a></li>
                <li><a href="#" className="hover:text-white hover:underline underline-offset-4 transition-all">FACEBOOK</a></li>
                <li><a href="#" className="hover:text-white hover:underline underline-offset-4 transition-all">TWITTER</a></li>
                <li><a href="#" className="hover:text-white hover:underline underline-offset-4 transition-all">PINTEREST</a></li>
                <li><a href="#" className="hover:text-white hover:underline underline-offset-4 transition-all">TIKTOK</a></li>
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-bold tracking-[0.2em] mb-6 text-gray-400">COMPANY</h4>
              <ul className="space-y-3 text-xs tracking-wide text-gray-300">
                <li><a href="#" className="hover:text-white hover:underline underline-offset-4 transition-all">ABOUT US</a></li>
                <li><a href="#" className="hover:text-white hover:underline underline-offset-4 transition-all">CAREERS</a></li>
                <li><a href="#" className="hover:text-white hover:underline underline-offset-4 transition-all">PRESS</a></li>
                <li><a href="#" className="hover:text-white hover:underline underline-offset-4 transition-all">SUSTAINABILITY</a></li>
              </ul>
            </div>
          </div>

          <div className="pt-8 border-t border-gray-800 flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="flex flex-col items-center md:items-start gap-2">
              <h3 className="text-2xl font-black tracking-tighter text-white">ARC</h3>
              <p className="text-[9px] tracking-[0.3em] text-gray-500">AGENTIC RETAIL COMMERCE</p>
            </div>
            <div className="flex flex-col items-center md:items-end gap-2">
              <p className="text-[10px] tracking-widest text-gray-500">© 2026 ARC. ALL RIGHTS RESERVED.</p>
              <p className="text-[9px] tracking-[0.2em] text-gray-600">POWERED BY CIRCLE • REPLICATE • OPENAI</p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
