-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Create Products table
create table public.products (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  category text not null,
  price numeric default 0,
  currency text default 'USDC',
  images jsonb default '[]'::jsonb,
  assets jsonb,
  published boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Create Jobs table
create table public.jobs (
  id uuid primary key default uuid_generate_v4(),
  product_id uuid references public.products(id),
  product_name text,
  variants jsonb default '[]'::jsonb,
  status text not null,
  cost numeric default 0,
  currency text default 'USDC',
  tx_hash text,
  triggered_by text,
  files jsonb default '[]'::jsonb,
  assets jsonb,
  metadata jsonb,
  receipt jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Enable Row Level Security (RLS) but allow public access for demo
alter table public.products enable row level security;
alter table public.jobs enable row level security;

create policy "Allow public read access to products"
  on public.products for select using (true);

create policy "Allow public insert/update access to products"
  on public.products for all using (true);

create policy "Allow public read access to jobs"
  on public.jobs for select using (true);

create policy "Allow public insert/update access to jobs"
  on public.jobs for all using (true);

-- Storage Buckets (requires manual creation or via Storage API, but this script is for SQL Editor)
-- Note: You must create 'uploads' and 'generated' buckets in the Supabase Dashboard Storage section.
-- Make sure they are "Public".
