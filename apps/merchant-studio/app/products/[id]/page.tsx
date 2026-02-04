'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { apiGet } from '../../lib/api';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { cn } from '../../lib/cn';
import { Button, Card, CardBody, CardHeader, Page } from '../../components/ui';

type Product = {
  id: string;
  name: string;
  category: string;
  price: number;
  currency: string;
  published: boolean;
  images: string[];
  assets?: { glb?: string; video?: string; poster?: string };
  updatedAt: string;
};

export default function ProductDetailPage() {
  const params = useParams();
  const id = params?.id as string;
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    apiGet<Product>(`/api/products/${id}`)
      .then((data) => {
        if (!cancelled) setProduct(data);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const storefrontUrl = useMemo(
    () => process.env.NEXT_PUBLIC_STOREFRONT_URL || 'https://storefront-arc.vercel.app',
    []
  );

  return (
    <Page>
      <div className="max-w-7xl mx-auto space-y-4 md:space-y-5">
        {/* Header */}
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div className="space-y-1">
            <h1 className="text-3xl font-black text-black">{product?.name ?? 'Product'}</h1>
            <p className="text-gray-700 font-medium text-sm font-mono">{id}</p>
          </div>
          <div className="flex items-center gap-3">
            {product && (
              <div
                className={cn(
                  'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]',
                  product.published ? 'bg-yellow-300 text-black' : 'bg-white text-black'
                )}
              >
                {product.published ? 'Published' : 'Draft'}
              </div>
            )}
            <Link href="/products">
              <Button variant="secondary">
                <ArrowLeft size={16} /> Back
              </Button>
            </Link>
          </div>
        </div>

        {loading && <div className="text-sm font-bold text-gray-700">Loading product...</div>}

        {!loading && !product && <div className="text-sm font-bold text-gray-700">Product not found.</div>}

      {product && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 space-y-6">
            <Card className="overflow-hidden">
              <CardHeader
                title="Generated images (4)"
                subtitle="These are the 4 portrait outputs (9:16)."
                right={
                  <a
                    className="inline-flex items-center gap-1 text-sm font-bold text-black hover:underline"
                    href={`${storefrontUrl}/products/${product.id}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    View on Storefront <ExternalLink size={14} />
                  </a>
                }
              />
              <CardBody>
                {product.images?.length ? (
                  <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                    {product.images.slice(0, 4).map((src, idx) => (
                      <div
                        key={`${src}-${idx}`}
                        className="aspect-[9/16] bg-amber-50 overflow-hidden border-[3px] border-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]"
                      >
                        <img src={src} alt={`${product.name} ${idx + 1}`} className="w-full h-full object-cover" />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-sm font-bold text-gray-700">No generated images yet.</div>
                )}
              </CardBody>
            </Card>

            <Card className="overflow-hidden">
              <CardHeader title="Generated video" subtitle="Loop video output (9:16). Uses the same poster as image #1." />
              <CardBody className="space-y-3">
                {product.assets?.video ? (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-[280px_1fr]">
                    <div className="space-y-2">
                      <div className="text-xs font-black uppercase tracking-widest text-black/60">Poster</div>
                      <div className="aspect-[9/16] bg-amber-50 overflow-hidden border-[3px] border-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
                        <img
                          src={product.assets?.poster || product.images?.[0]}
                          alt="Poster"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-xs font-black uppercase tracking-widest text-black/60">Video</div>
                        <a
                          href={product.assets.video}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs font-black text-black hover:underline"
                        >
                          Open MP4
                        </a>
                      </div>
                      <div className="aspect-[9/16] bg-black overflow-hidden border-[3px] border-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
                        <video
                          src={product.assets.video}
                          className="w-full h-full object-cover"
                          controls
                          playsInline
                          muted
                          loop
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-sm font-bold text-gray-700">No video generated yet.</div>
                )}
              </CardBody>
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader title="Details" subtitle="Product metadata." />
              <CardBody>
              <dl className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <dt className="text-black/60 font-black">Category</dt>
                  <dd className="text-black font-black">{product.category}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-black/60 font-black">Price</dt>
                  <dd className="text-black font-black tabular-nums">
                    {product.price.toFixed(2)} {product.currency}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-black/60 font-black">Published</dt>
                  <dd className="text-black font-black">{product.published ? 'Yes' : 'No'}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-black/60 font-black">Updated</dt>
                  <dd className="text-black font-black">{new Date(product.updatedAt).toLocaleString()}</dd>
                </div>
              </dl>
              </CardBody>
            </Card>
          </div>
        </div>
      )}
      </div>
    </Page>
  );
}


