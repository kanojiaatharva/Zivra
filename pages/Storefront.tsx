
import React, { useState, useEffect } from 'react';
import { Card, SectionHeader, Button } from '../components/UI';
import { MOCK_PRODUCTS, CURRENCY_SYMBOL } from '../constants';
import { ShoppingCart, Heart, Share2 } from 'lucide-react';
import { Product } from '../types';

export const Storefront = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [filter, setFilter] = useState('All');

  useEffect(() => {
    const localProductsStr = localStorage.getItem('arc_local_products');
    const localProducts = localProductsStr ? JSON.parse(localProductsStr) : [];
    const allProducts = [...localProducts, ...MOCK_PRODUCTS].filter(p => p.published);
    setProducts(allProducts);
  }, []);

  return (
    <div className="space-y-12">
      <div className="bg-[#FFD400] border-4 border-black p-12 rounded-2xl text-center nb-shadow">
        <h1 className="text-6xl font-black uppercase tracking-tighter mb-2">ARC COLLECTION</h1>
        <p className="text-xl font-bold uppercase tracking-widest text-black/60">Live Inventory Engine • India</p>
      </div>

      <div className="flex justify-center gap-4">
        {['All', 'Men', 'Women', 'Kids'].map(cat => (
          <button 
            key={cat}
            onClick={() => setFilter(cat)}
            className={`px-8 py-2 border-4 border-black rounded-xl font-black uppercase transition-all ${filter === cat ? 'bg-[#FFD400]' : 'bg-white hover:bg-gray-100'}`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-10">
        {products.length === 0 ? (
          <div className="col-span-full py-20 text-center">
            <p className="text-2xl font-black uppercase text-gray-300">Catalog is currently offline.</p>
          </div>
        ) : (
          products
            .filter(p => filter === 'All' || p.category.toUpperCase() === filter.toUpperCase())
            .map((product) => (
            <Card key={product.id} className="group">
              <div className="relative h-80 -mx-6 -mt-6 border-b-4 border-black mb-6 overflow-hidden bg-gray-100">
                <img src={product.imageUrl} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                <button className="absolute top-4 right-4 p-2 bg-white nb-border rounded-full hover:bg-red-50 transition-colors">
                  <Heart size={18} />
                </button>
              </div>
              
              <div className="space-y-4">
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="text-xl font-black uppercase leading-tight">{product.name}</h4>
                    <p className="text-sm font-bold text-gray-500 uppercase">{product.category}</p>
                  </div>
                  <p className="text-xl font-black">{CURRENCY_SYMBOL}{product.cost.toLocaleString('en-IN')}</p>
                </div>
                
                <div className="flex gap-2">
                  <Button className="flex-1 flex items-center justify-center gap-2 py-3 text-xs bg-black text-white">
                    <ShoppingCart size={18} /> BUY NOW
                  </Button>
                  <button className="p-3 border-4 border-black rounded-xl hover:bg-gray-100 nb-button bg-white">
                    <Share2 size={18} />
                  </button>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};
