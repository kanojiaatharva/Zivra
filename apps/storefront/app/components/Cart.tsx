'use client';

import { X, ShoppingBag } from 'lucide-react';
import Link from 'next/link';
import { useCart } from './CartContext';

interface CartProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function Cart({ isOpen, onClose }: CartProps) {
  if (!isOpen) return null;

  const cart = useCart();
  const items = cart.state.items;

  return (
    <div className="fixed inset-0 z-[60]">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />
      
      {/* Drawer */}
      <div className="absolute right-0 top-0 h-full w-full max-w-md bg-white flex flex-col animate-in slide-in-from-right duration-300">
        <div className="flex items-center justify-between p-6 md:p-8 border-b border-gray-100">
          <h2 className="text-sm font-bold tracking-[0.2em] uppercase">Shopping Bag ({cart.itemCount})</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 transition-colors">
            <X size={20} strokeWidth={1.5} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-8">
          {items.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-gray-400 gap-4">
              <ShoppingBag size={32} strokeWidth={1} />
              <div className="text-xs tracking-widest uppercase">Your bag is empty</div>
            </div>
          )}

          {items.map((item) => (
            <div key={item.productId} className="flex gap-6">
              <div className="w-24 aspect-[3/4] bg-gray-100 shrink-0 overflow-hidden relative group">
                <img
                  src={item.image || 'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=800&q=80'}
                  alt={item.name}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="flex-1 flex flex-col justify-between min-w-0 py-1">
                <div className="space-y-1">
                  <h3 className="text-xs font-bold tracking-widest uppercase truncate">{item.name}</h3>
                  <p className="text-[10px] text-gray-500 tracking-wide uppercase">REF. {item.productId.slice(0, 8)}</p>
                </div>
                
                <div className="flex justify-between items-end">
                  <div className="flex items-center gap-4 border border-gray-200 px-3 py-1">
                    <button
                      className="text-xs w-4 hover:text-gray-500 transition-colors"
                      onClick={() => cart.setQuantity(item.productId, item.quantity - 1)}
                      aria-label="decrease"
                    >
                      -
                    </button>
                    <span className="text-xs font-medium w-4 text-center">{item.quantity}</span>
                    <button
                      className="text-xs w-4 hover:text-gray-500 transition-colors"
                      onClick={() => cart.setQuantity(item.productId, item.quantity + 1)}
                      aria-label="increase"
                    >
                      +
                    </button>
                  </div>
                  
                  <div className="text-right">
                    <p className="text-xs font-medium tracking-wide">
                      {(item.unitPrice * item.quantity).toFixed(2)} {item.currency}
                    </p>
                    <button
                      onClick={() => cart.removeItem(item.productId)}
                      className="text-[10px] text-gray-400 hover:text-black uppercase tracking-wider underline underline-offset-2 mt-1 transition-colors"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="border-t border-gray-100 p-6 md:p-8 space-y-6 bg-gray-50/50">
          <div className="space-y-3 text-xs tracking-wide">
            <div className="flex justify-between">
              <span className="text-gray-500 uppercase">Subtotal</span>
              <span className="font-medium">{cart.subtotal.toFixed(2)} USDC</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500 uppercase">Shipping</span>
              <span className="text-black uppercase">Calculated at checkout</span>
            </div>
            <div className="flex justify-between text-sm font-bold pt-4 border-t border-gray-200 mt-4">
              <span className="uppercase">Total</span>
              <span>{cart.subtotal.toFixed(2)} USDC</span>
            </div>
          </div>
          <Link
            href="/checkout"
            onClick={onClose}
            className={`w-full bg-black text-white h-14 text-xs font-bold tracking-[0.2em] uppercase hover:bg-gray-900 transition-all flex items-center justify-center gap-3 ${items.length === 0 ? 'pointer-events-none opacity-50' : ''}`}
          >
            Process Order
          </Link>
        </div>
      </div>
    </div>
  );
}
