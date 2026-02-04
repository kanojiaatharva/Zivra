'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useCart } from '../components/CartContext';
import { apiPostJson } from '../lib/api';
import { ArrowLeft } from 'lucide-react';

export default function CheckoutPage() {
  const cart = useCart();
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [address1, setAddress1] = useState('');
  const [address2, setAddress2] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('US');
  const [error, setError] = useState<string | null>(null);

  const placeOrder = async () => {
    setError(null);
    setLoading(true);
    try {
      const order = await apiPostJson<any>('/api/orders', {
        lines: cart.state.items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        shipping: { fullName, email, address1, address2, city, state, postalCode, country },
      });
      cart.clear();
      router.push(`/order-success?orderId=${encodeURIComponent(order.id)}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Checkout failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-black font-sans selection:bg-black selection:text-white">
      <header className="border-b border-gray-100 sticky top-0 bg-white z-50">
        <div className="max-w-[1440px] mx-auto px-6 h-20 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-4 group">
            <ArrowLeft size={20} strokeWidth={1} className="group-hover:opacity-60 transition-opacity" />
            <span className="text-2xl font-black tracking-tighter">ARC</span>
          </Link>
          <div className="text-xs font-bold tracking-[0.2em] uppercase text-gray-400">Secure Checkout</div>
        </div>
      </header>

      <main className="max-w-[1440px] mx-auto px-6 py-12 lg:py-20 grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-12 lg:gap-24">
        {/* Left: Form */}
        <div className="space-y-12">
          <div>
            <h1 className="text-3xl font-black tracking-tighter uppercase mb-2">Delivery Details</h1>
            <p className="text-sm text-gray-500 font-light">Please enter your shipping information.</p>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-100 text-red-600 px-4 py-3 text-xs font-medium tracking-wide uppercase">
              {error}
            </div>
          )}

          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-[10px] font-bold tracking-widest uppercase text-gray-500">Full Name</label>
                <input 
                  className="w-full h-12 px-4 border border-gray-200 focus:border-black focus:ring-0 outline-none transition-colors text-sm placeholder:text-gray-300"
                  placeholder="JOHN DOE"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold tracking-widest uppercase text-gray-500">Email Address</label>
                <input 
                  className="w-full h-12 px-4 border border-gray-200 focus:border-black focus:ring-0 outline-none transition-colors text-sm placeholder:text-gray-300"
                  placeholder="JOHN@EXAMPLE.COM"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-bold tracking-widest uppercase text-gray-500">Street Address</label>
              <input 
                className="w-full h-12 px-4 border border-gray-200 focus:border-black focus:ring-0 outline-none transition-colors text-sm placeholder:text-gray-300"
                placeholder="123 FASHION AVE"
                value={address1}
                onChange={(e) => setAddress1(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-bold tracking-widest uppercase text-gray-500">Apartment, Suite, etc. (Optional)</label>
              <input 
                className="w-full h-12 px-4 border border-gray-200 focus:border-black focus:ring-0 outline-none transition-colors text-sm placeholder:text-gray-300"
                placeholder="UNIT 4B"
                value={address2}
                onChange={(e) => setAddress2(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-[10px] font-bold tracking-widest uppercase text-gray-500">City</label>
                <input 
                  className="w-full h-12 px-4 border border-gray-200 focus:border-black focus:ring-0 outline-none transition-colors text-sm placeholder:text-gray-300"
                  placeholder="NEW YORK"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold tracking-widest uppercase text-gray-500">State / Province</label>
                <input 
                  className="w-full h-12 px-4 border border-gray-200 focus:border-black focus:ring-0 outline-none transition-colors text-sm placeholder:text-gray-300"
                  placeholder="NY"
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold tracking-widest uppercase text-gray-500">Postal Code</label>
                <input 
                  className="w-full h-12 px-4 border border-gray-200 focus:border-black focus:ring-0 outline-none transition-colors text-sm placeholder:text-gray-300"
                  placeholder="10001"
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold tracking-widest uppercase text-gray-500">Country</label>
                <input 
                  className="w-full h-12 px-4 border border-gray-200 focus:border-black focus:ring-0 outline-none transition-colors text-sm placeholder:text-gray-300"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="pt-8 border-t border-gray-100">
            <button
              disabled={loading || cart.state.items.length === 0}
              onClick={placeOrder}
              className="w-full bg-black text-white h-14 text-xs font-bold tracking-[0.2em] uppercase hover:bg-gray-900 transition-all disabled:opacity-50"
            >
              {loading ? 'PROCESSING...' : `PAY ${cart.subtotal.toFixed(2)} USDC`}
            </button>
            <p className="text-center mt-4 text-[10px] text-gray-400 uppercase tracking-wide">
              Secure payment via Arc Blockchain
            </p>
          </div>
        </div>

        {/* Right: Summary */}
        <aside className="lg:pl-12 lg:border-l border-gray-100 h-fit sticky top-24">
          <h2 className="text-xs font-bold tracking-[0.2em] uppercase mb-8 text-gray-400">Order Summary</h2>
          <div className="space-y-6">
            {cart.state.items.map((i) => (
              <div key={i.productId} className="flex gap-4">
                <div className="w-16 aspect-[3/4] bg-gray-100 relative">
                  <img 
                    src={i.image || 'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=800&q=80'} 
                    className="absolute inset-0 w-full h-full object-cover" 
                    alt={i.name}
                  />
                  <div className="absolute -top-2 -right-2 w-5 h-5 bg-black text-white text-[10px] flex items-center justify-center font-bold rounded-full">
                    {i.quantity}
                  </div>
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-center">
                  <div className="text-xs font-bold uppercase truncate">{i.name}</div>
                  <div className="text-xs text-gray-500 mt-1">{(i.unitPrice * i.quantity).toFixed(2)} {i.currency}</div>
                </div>
              </div>
            ))}
            
            <div className="pt-8 border-t border-gray-100 space-y-3">
              <div className="flex justify-between text-xs tracking-wide">
                <span className="text-gray-500 uppercase">Subtotal</span>
                <span className="font-medium">{cart.subtotal.toFixed(2)} USDC</span>
              </div>
              <div className="flex justify-between text-xs tracking-wide">
                <span className="text-gray-500 uppercase">Shipping</span>
                <span className="text-black uppercase font-bold">Free</span>
              </div>
              <div className="flex justify-between text-sm font-bold pt-4 border-t border-gray-100 mt-4">
                <span className="uppercase">Total</span>
                <span>{cart.subtotal.toFixed(2)} USDC</span>
              </div>
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}
