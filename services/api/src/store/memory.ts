import type { Job, Order, Product } from '../types';

export const memoryDb: {
  products: Product[];
  jobs: Job[];
  orders: Order[];
} = {
  products: [],
  jobs: [],
  orders: [],
};

export function nowIso(): string {
  return new Date().toISOString();
}


