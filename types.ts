
export enum JobStatus {
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  PROCESSING = 'PROCESSING',
  PENDING = 'PENDING'
}

export interface Job {
  id: string;
  productName: string;
  status: JobStatus;
  cost: number;
  txHash: string;
  createdAt: string;
  category: string;
  gender: string;
  previewUrl?: string;
}

export interface Product {
  id: string;
  name: string;
  category: string;
  gender: string;
  published: boolean;
  imageUrl: string;
  videoUrl?: string;
  cost: number;
}

export interface Receipt {
  id: string;
  productName: string;
  jobId: string;
  timestamp: string;
  cost: number;
  txHash: string;
}
