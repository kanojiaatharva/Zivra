
import React from 'react';
import { Card, SectionHeader, Button } from '../components/UI';
import { MOCK_RECEIPTS, CURRENCY_SYMBOL } from '../constants';
import { Wallet, CreditCard, Download, ExternalLink } from 'lucide-react';

export const Billing = () => {
  return (
    <div className="space-y-12">
      <SectionHeader title="Billing & Wallet" subtitle="Settlement logs for neural processing jobs." />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <Card className="bg-[#FFD400] nb-shadow">
          <div className="flex justify-between items-start mb-8">
            <div className="p-3 bg-white border-2 border-black rounded-xl">
              <Wallet size={32} />
            </div>
            <div className="text-right">
              <p className="text-xs font-black uppercase text-gray-800 opacity-60">Payer Node ID</p>
              <p className="font-mono font-bold text-sm">0x82...1a9e</p>
            </div>
          </div>
          <div>
            <p className="text-sm font-black uppercase text-gray-800 opacity-60 mb-1">Available Credits</p>
            <h4 className="text-5xl font-black">{CURRENCY_SYMBOL} 4,720</h4>
            <p className="text-xs font-bold mt-2 opacity-60 uppercase">Indian Rupees (INR) • Mainnet</p>
          </div>
          <div className="mt-8 flex gap-4">
            <Button variant="secondary" className="flex-1 text-xs">RECHARGE</Button>
            <Button variant="secondary" className="flex-1 text-xs">HISTORY</Button>
          </div>
        </Card>

        <div className="space-y-8">
           <Card className="flex items-center justify-between">
              <div>
                 <p className="text-xs font-black uppercase text-gray-500 mb-1">Lifetime Engine Spend</p>
                 <h4 className="text-3xl font-black">{CURRENCY_SYMBOL} 1,24,850</h4>
              </div>
              <CreditCard size={32} className="text-gray-200" />
           </Card>
           <Card className="flex items-center justify-between">
              <div>
                 <p className="text-xs font-black uppercase text-gray-500 mb-1">Receipts Generated</p>
                 <h4 className="text-3xl font-black">124</h4>
              </div>
              <Download size={32} className="text-gray-200" />
           </Card>
        </div>
      </div>

      <Card headerTitle="SETTLEMENT HISTORY">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-left border-b-4 border-black">
                <th className="pb-4 font-black uppercase text-xs">ID</th>
                <th className="pb-4 font-black uppercase text-xs">Timestamp</th>
                <th className="pb-4 font-black uppercase text-xs">Amount</th>
                <th className="pb-4 font-black uppercase text-xs">Network Hash</th>
                <th className="pb-4 font-black uppercase text-xs text-right">Invoice</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {MOCK_RECEIPTS.map((rec) => (
                <tr key={rec.id} className="hover:bg-gray-50">
                  <td className="py-4">
                    <p className="font-black text-xs uppercase text-gray-500">{rec.jobId}</p>
                  </td>
                  <td className="py-4 text-xs font-bold text-gray-500">
                    {new Date(rec.timestamp).toLocaleString()}
                  </td>
                  <td className="py-4 font-black text-sm">{CURRENCY_SYMBOL} {rec.cost}</td>
                  <td className="py-4 font-mono text-[10px] font-bold text-blue-600">
                    <div className="flex items-center gap-1">
                      {rec.txHash} <ExternalLink size={12} />
                    </div>
                  </td>
                  <td className="py-4 text-right">
                    <Button variant="ghost" className="p-2">
                       <Download size={16} />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};
