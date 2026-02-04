'use client';

import { useMemo, useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { ShoppingBag, ArrowLeft, Play, X, ChevronRight, Share2, Plus } from 'lucide-react';
import Link from 'next/link';
import Cart from '../../components/Cart';
import { useCart } from '../../components/CartContext';
import { apiGet } from '../../lib/api';

export default function ProductDetail() {
  const params = useParams();
  const [size, setSize] = useState<string | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const cart = useCart();
  const [product, setProduct] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showSizeGuide, setShowSizeGuide] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const id = params?.id as string;
    if (!id) return;
    setLoading(true);
    apiGet<any>(`/api/products/${id}`)
      .then((p) => {
        if (!cancelled) setProduct(p);
      })
      .catch(() => {
        if (!cancelled) setProduct(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [params]);

  const display = useMemo(() => {
    if (!product) return null;
    const videoUrl =
      product.assets?.video ||
      'https://cdn.coverr.co/videos/coverr-fashion-model-posing-in-neon-lights-5636/1080p.mp4';
    
    // Ensure we have at least 4 images for the grid, filling with duplicates if needed for the demo
    let images: string[] = Array.isArray(product.images) ? product.images : [];
    if (images.length < 4 && images.length > 0) {
        images = [...images, ...images, ...images, ...images].slice(0, 4);
    }
    
    return {
      id: product.id,
      name: product.name,
      price: `${Number(product.price).toFixed(2)} ${product.currency ?? 'USDC'}`,
      description:
        'Tailored from premium technical fabric with AI-generated design patterns. Features a structured silhouette with modern detailing. Verified authentic on the Arc blockchain.',
      composition: '100% Cotton / Lining: 100% Silk',
      ref: `REF. ${product.id.slice(0, 8).toUpperCase()}`,
      videoUrl,
      images: images.slice(0, 4), // Take exactly 4 images
    };
  }, [product]);

  return (
    <div className="min-h-screen bg-white text-black font-sans selection:bg-black selection:text-white">
      <Cart isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />
      
      {/* Navbar */}
      <nav className="fixed top-0 left-0 right-0 z-40 px-6 md:px-12 py-6 flex justify-between items-start pointer-events-none mix-blend-difference text-white">
        <Link href="/" className="pointer-events-auto hover:opacity-70 transition-opacity">
          <ArrowLeft size={24} strokeWidth={1} />
        </Link>
        <div className="pointer-events-auto flex items-center gap-6">
          <button className="hover:opacity-70 transition-opacity">
            <SearchIcon />
          </button>
          <button
            className="hover:opacity-70 transition-opacity relative"
            onClick={() => setIsCartOpen(true)}
          >
            <ShoppingBag size={24} strokeWidth={1} />
            {cart.itemCount > 0 && (
              <span className="absolute -top-1 -right-1 h-3 w-3 bg-white text-black text-[8px] flex items-center justify-center font-bold">
                {cart.itemCount}
              </span>
            )}
          </button>
        </div>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-[1.8fr_1fr] min-h-screen">
        {/* Left: Media Grid */}
        <div className="bg-white pb-12 lg:pb-0">
          {loading ? (
            <div className="h-screen w-full flex items-center justify-center text-xs tracking-widest text-gray-400">
              LOADING PRODUCT...
            </div>
          ) : !display ? (
            <div className="h-screen w-full flex items-center justify-center text-xs tracking-widest text-gray-400">
              PRODUCT NOT FOUND
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-1 w-full">
              {/* 1. Video (Large / First) */}
              <div className="relative aspect-[9/16] bg-gray-50 md:col-span-1">
                <video
                  src={display.videoUrl}
                  className="absolute inset-0 w-full h-full object-cover"
                  autoPlay
                  loop
                  muted
                  playsInline
                />
              </div>

              {/* 2. Image 1 */}
              {display.images[0] && (
                <div className="relative aspect-[9/16] bg-gray-50">
                  <img
                    src={display.images[0]}
                    alt={`${display.name} 1`}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                </div>
              )}

              {/* 3. Image 2 */}
              {display.images[1] && (
                <div className="relative aspect-[9/16] bg-gray-50">
                  <img
                    src={display.images[1]}
                    alt={`${display.name} 2`}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                </div>
              )}

              {/* 4. Image 3 */}
              {display.images[2] && (
                <div className="relative aspect-[9/16] bg-gray-50">
                  <img
                    src={display.images[2]}
                    alt={`${display.name} 3`}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                </div>
              )}
              
               {/* 5. Image 4 (Full width on mobile if odd, or fit in grid) */}
               {display.images[3] && (
                <div className="relative aspect-[9/16] bg-gray-50 md:col-span-2 lg:col-span-2 xl:col-span-1">
                  <img
                    src={display.images[3]}
                    alt={`${display.name} 4`}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Product Info (Sticky) */}
        <div className="relative bg-white">
          <div className="lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto px-6 py-12 md:px-12 md:py-24 flex flex-col">
            <div className="space-y-10 max-w-md mx-auto w-full">
              {/* Header */}
              <div className="space-y-2">
                <h1 className="text-3xl md:text-4xl lg:text-5xl font-black tracking-tighter uppercase leading-[0.9]">
                  {display?.name}
                </h1>
                <div className="flex justify-between items-baseline pt-2">
                    <p className="text-lg font-medium tracking-tight">{display?.price}</p>
                    <p className="text-[10px] text-gray-400 tracking-widest">{display?.ref}</p>
                </div>
              </div>

              {/* Description */}
              <div className="space-y-6 text-sm leading-relaxed text-gray-600 font-light">
                <p>{display?.description}</p>
                
                <div className="space-y-2 pt-2">
                  <p className="text-[10px] font-bold text-black tracking-widest uppercase">Composition</p>
                  <p className="text-xs">{display?.composition}</p>
                </div>
              </div>

              {/* Size Selector */}
              <div className="space-y-4 pt-4">
                <div className="flex justify-between items-center text-[10px] tracking-widest font-bold">
                  <span>SELECT SIZE</span>
                  <button 
                    onClick={() => setShowSizeGuide(!showSizeGuide)}
                    className="text-gray-400 hover:text-black transition-colors underline underline-offset-4"
                  >
                    SIZE GUIDE
                  </button>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {['S', 'M', 'L', 'XL'].map((s) => (
                    <button
                      key={s}
                      onClick={() => setSize(s)}
                      className={`h-12 flex items-center justify-center text-xs font-bold border transition-all ${
                        size === s 
                          ? 'border-black bg-black text-white' 
                          : 'border-gray-200 hover:border-black text-gray-900'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                {!size && <p className="text-[10px] text-red-500 font-medium h-4">Please select a size.</p>}
              </div>

              {/* Actions */}
              <div className="pt-6 space-y-3">
                <button
                  className="w-full bg-black text-white h-14 text-xs font-bold tracking-[0.2em] uppercase hover:bg-gray-900 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3"
                  disabled={!product || !size}
                  onClick={() => {
                    if (!product || !size) return;
                    cart.addItem(
                      {
                        productId: product.id,
                        name: `${product.name} (${size})`,
                        unitPrice: Number(product.price),
                        currency: product.currency ?? 'USDC',
                        image: product.assets?.poster || product.images?.[0],
                      },
                      1
                    );
                    setIsCartOpen(true);
                  }}
                >
                  Add to Bag
                </button>
                <button className="w-full border border-gray-200 h-14 text-[10px] font-bold tracking-widest uppercase hover:border-black transition-colors flex items-center justify-center gap-2">
                  <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                  Check In-Store Availability
                </button>
              </div>

              {/* Info Accordions (Visual only) */}
              <div className="pt-12 space-y-6">
                <div className="flex gap-4 text-[10px] font-bold tracking-widest uppercase text-gray-400">
                    <span className="flex items-center gap-1"><Plus size={10} /> SHIPPING</span>
                    <span className="flex items-center gap-1"><Plus size={10} /> RETURNS</span>
                    <span className="flex items-center gap-1"><Plus size={10} /> SHARE</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Size Guide Modal (Basic) */}
      {showSizeGuide && (
        <div className="fixed inset-0 z-[70] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setShowSizeGuide(false)}>
          <div className="bg-white p-8 max-w-md w-full relative animate-in fade-in zoom-in-95 duration-200" onClick={e => e.stopPropagation()}>
            <button onClick={() => setShowSizeGuide(false)} className="absolute top-4 right-4 p-2 hover:bg-gray-100">
              <X size={20} />
            </button>
            <h3 className="text-sm font-bold tracking-[0.2em] mb-6 uppercase">Size Guide</h3>
            <div className="space-y-4 text-xs text-gray-600">
              <div className="grid grid-cols-3 border-b pb-2 font-bold text-black">
                <span>Size</span>
                <span>Chest</span>
                <span>Waist</span>
              </div>
              <div className="grid grid-cols-3 border-b pb-2">
                <span>S</span>
                <span>34-36"</span>
                <span>28-30"</span>
              </div>
              <div className="grid grid-cols-3 border-b pb-2">
                <span>M</span>
                <span>38-40"</span>
                <span>32-34"</span>
              </div>
              <div className="grid grid-cols-3 border-b pb-2">
                <span>L</span>
                <span>42-44"</span>
                <span>36-38"</span>
              </div>
              <div className="grid grid-cols-3 border-b pb-2">
                <span>XL</span>
                <span>46-48"</span>
                <span>40-42"</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SearchIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8"></circle>
      <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
    </svg>
  )
}
