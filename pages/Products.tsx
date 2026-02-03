
import React, { useEffect, useState } from 'react';
import { SectionHeader, Button, Table } from '../components/UI';
import { MOCK_PRODUCTS, CURRENCY_SYMBOL } from '../constants';
import { MoreVertical, Video } from 'lucide-react';
import { Product } from '../types';

export const Products = () => {
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    const localProductsStr = localStorage.getItem('arc_local_products');
    const localProducts = localProductsStr ? JSON.parse(localProductsStr) : [];
    // Combine mock data with locally created ones
    setProducts([...localProducts, ...MOCK_PRODUCTS]);
  }, []);

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-end">
        <SectionHeader title="Products" subtitle="Inventory synced across your retail channels." />
        <div className="flex gap-3 mb-8">
           <div className="bg-white nb-border flex items-center px-4 py-2 w-[450px]">
            <input 
              type="text" 
              placeholder="SEARCH CATALOG..." 
              className="bg-transparent focus:outline-none text-[11px] font-black w-full uppercase"
            />
          </div>
          <Button onClick={() => window.location.hash = '#/new'}>New Generation</Button>
        </div>
      </div>

      <Table headers={['PRODUCT', 'CATEGORY', 'PRICE', 'STATUS', 'ASSETS', 'ACTIONS']}>
        {products.map((product) => (
          <tr key={product.id} className="hover:bg-gray-50 group">
            <td className="px-5 py-4 border-r-[3px] border-black">
              <p className="text-[13px] font-black uppercase leading-none">{product.name}</p>
              <p className="text-[10px] font-black text-gray-400 mt-1 uppercase tracking-tight">{product.id}</p>
            </td>
            <td className="px-5 py-4 border-r-[3px] border-black font-black text-[11px] uppercase text-gray-600">
              {product.category.toLowerCase()}
            </td>
            <td className="px-5 py-4 border-r-[3px] border-black font-black text-[13px] uppercase">
              {CURRENCY_SYMBOL} {product.cost.toLocaleString('en-IN')}
            </td>
            <td className="px-5 py-4 border-r-[3px] border-black">
              <div className={`nb-border px-3 py-1.5 inline-block rounded-md text-[10px] font-black uppercase ${product.published ? 'bg-[#FFD400] nb-shadow-sm' : 'bg-white'}`}>
                {product.published ? 'Active' : 'Draft'}
              </div>
            </td>
            <td className="px-5 py-4 border-r-[3px] border-black">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 nb-border rounded-sm overflow-hidden bg-gray-100">
                  <img src={product.imageUrl} className="w-full h-full object-cover" />
                </div>
                <div className="flex items-center gap-1 text-[9px] font-black text-gray-400 uppercase ml-2">
                  <Video size={14} className="text-gray-300" />
                  HD LOOP
                </div>
              </div>
            </td>
            <td className="px-5 py-4 text-right">
              <div className="flex items-center justify-end gap-2">
                <Button variant="secondary" className="px-3 py-1.5 text-[10px]">EDIT</Button>
                <button className="nb-border p-1 bg-white hover:bg-gray-100"><MoreVertical size={16} /></button>
              </div>
            </td>
          </tr>
        ))}
      </Table>
    </div>
  );
};
