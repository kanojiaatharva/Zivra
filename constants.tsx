
import React from 'react';
import { Job, JobStatus, Product, Receipt } from './types';

export const PRIMARY_YELLOW = '#FFD400';
export const CURRENCY_SYMBOL = '₹';

export const MOCK_JOBS: Job[] = [
  {
    id: 'JOB-4821',
    productName: 'Cyberpunk Varsity Jacket',
    status: JobStatus.COMPLETED,
    cost: 1250,
    txHash: '0x742d...af4e',
    createdAt: '2023-11-20T10:30:00Z',
    category: 'Men',
    gender: 'Man',
    previewUrl: 'https://picsum.photos/seed/jacket/400/600'
  },
  {
    id: 'JOB-9012',
    productName: 'Neon Wave Sneakers',
    status: JobStatus.PROCESSING,
    cost: 820,
    txHash: '0x9a3c...b2c1',
    createdAt: '2023-11-21T14:15:00Z',
    category: 'Kids',
    gender: 'Neutral',
    previewUrl: 'https://picsum.photos/seed/shoes/400/600'
  },
  {
    id: 'JOB-1284',
    productName: 'Minimalist Linen Dress',
    status: JobStatus.FAILED,
    cost: 1500,
    txHash: '0x1c4d...eef8',
    createdAt: '2023-11-19T09:45:00Z',
    category: 'Women',
    gender: 'Woman'
  }
];

export const MOCK_PRODUCTS: Product[] = [
  {
    id: 'PROD-001',
    name: 'Cyberpunk Varsity Jacket',
    category: 'Men',
    gender: 'Man',
    published: true,
    imageUrl: 'https://picsum.photos/seed/jacket/400/600',
    cost: 1250
  },
  {
    id: 'PROD-002',
    name: 'Minimalist Linen Dress',
    category: 'Women',
    gender: 'Woman',
    published: false,
    imageUrl: 'https://picsum.photos/seed/dress/400/600',
    cost: 1500
  }
];

export const MOCK_RECEIPTS: Receipt[] = MOCK_JOBS.map(job => ({
  id: `REC-${job.id}`,
  productName: job.productName,
  jobId: job.id,
  timestamp: job.createdAt,
  cost: job.cost,
  txHash: job.txHash
}));
