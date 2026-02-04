'use client';

import { createContext, useContext, useEffect, useMemo, useState } from 'react';

export type CartItem = {
  productId: string;
  name: string;
  unitPrice: number;
  currency: string;
  image?: string;
  quantity: number;
};

type CartState = {
  items: CartItem[];
};

type CartApi = {
  state: CartState;
  itemCount: number;
  subtotal: number;
  addItem: (item: Omit<CartItem, 'quantity'>, quantity?: number) => void;
  removeItem: (productId: string) => void;
  setQuantity: (productId: string, quantity: number) => void;
  clear: () => void;
};

const CartCtx = createContext<CartApi | null>(null);

const STORAGE_KEY = 'zara_arc_cart_v1';

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<CartState>({ items: [] });

  // Load from storage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as CartState;
      if (parsed?.items && Array.isArray(parsed.items)) {
        setState({ items: parsed.items });
      }
    } catch {
      // ignore
    }
  }, []);

  // Persist
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [state]);

  const api = useMemo<CartApi>(() => {
    const itemCount = state.items.reduce((sum, i) => sum + i.quantity, 0);
    const subtotal = state.items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);

    const addItem: CartApi['addItem'] = (item, quantity = 1) => {
      setState((prev) => {
        const existing = prev.items.find((x) => x.productId === item.productId);
        if (existing) {
          return {
            items: prev.items.map((x) =>
              x.productId === item.productId ? { ...x, quantity: x.quantity + quantity } : x
            ),
          };
        }
        return { items: [...prev.items, { ...item, quantity }] };
      });
    };

    const removeItem: CartApi['removeItem'] = (productId) => {
      setState((prev) => ({ items: prev.items.filter((x) => x.productId !== productId) }));
    };

    const setQuantity: CartApi['setQuantity'] = (productId, quantity) => {
      const q = Math.max(1, Math.floor(quantity));
      setState((prev) => ({
        items: prev.items.map((x) => (x.productId === productId ? { ...x, quantity: q } : x)),
      }));
    };

    const clear: CartApi['clear'] = () => setState({ items: [] });

    return { state, itemCount, subtotal, addItem, removeItem, setQuantity, clear };
  }, [state]);

  return <CartCtx.Provider value={api}>{children}</CartCtx.Provider>;
}

export function useCart() {
  const ctx = useContext(CartCtx);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}


