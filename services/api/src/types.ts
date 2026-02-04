export type ISODateString = string;

export type Currency = 'USDC';
export type Chain = 'Arc';

export interface ProductAssets {
  glb?: string;
  video?: string;
  poster?: string;
}

export interface Product {
  id: string;
  name: string;
  category: string;
  price: number; // in USDC (demo)
  currency: Currency;
  images: string[];
  assets?: ProductAssets;
  published: boolean;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export type JobStatus = 'processing' | 'completed' | 'failed';

export interface PaymentReceipt {
  version: string;
  jobId: string;
  timestamp: ISODateString;
  payment: {
    chain: Chain;
    currency: Currency;
    amount: number;
    txHash: string;
  };
  deliverables: {
    count: number;
    hashes: string[];
  };
  signature: string;
}

export interface Job {
  id: string;
  productId: string;
  productName: string;
  variants: string[];
  status: JobStatus;
  cost: number;
  currency: Currency;
  txHash: string;
  createdAt: ISODateString;
  files: string[];
  assets?: ProductAssets;
  metadata?: Record<string, unknown>;
  triggeredBy: 'Agent' | 'User';
  receipt?: PaymentReceipt;
}

export interface OrderLine {
  productId: string;
  quantity: number;
  unitPrice: number;
  nameSnapshot: string;
}

export interface ShippingInfo {
  fullName: string;
  email: string;
  address1: string;
  address2?: string;
  city: string;
  state?: string;
  postalCode: string;
  country: string;
}

export interface Order {
  id: string;
  createdAt: ISODateString;
  currency: Currency;
  lines: OrderLine[];
  shipping: ShippingInfo;
  subtotal: number;
  shippingCost: number;
  total: number;
  txHash?: string;
}


