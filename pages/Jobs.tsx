
import React from 'react';
import { SectionHeader, Button, Table, Badge } from '../components/UI';
import { MOCK_JOBS } from '../constants';
import { Filter, MoreVertical, Search } from 'lucide-react';

export const Jobs = () => {
  return (
    <div className="space-y-8">
      <div className="flex justify-between items-end">
        <SectionHeader title="Jobs" subtitle="Manage and track all generation jobs in one place" />
        <div className="flex gap-3 mb-8">
          <div className="bg-white nb-border flex items-center px-4 py-2 w-[450px]">
            <Search className="text-gray-400 mr-2" size={16} strokeWidth={3} />
            <input 
              type="text" 
              placeholder="SEARCH PRODUCT NAME, JOB ID, TX HASH..." 
              className="bg-transparent focus:outline-none text-[11px] font-black w-full"
            />
          </div>
          <Button variant="secondary" className="flex items-center gap-2">
            <Filter size={16} /> FILTER
          </Button>
        </div>
      </div>

      <Table headers={['PRODUCT', 'STATUS', 'IMAGES', 'COST', 'TX', 'ACTIONS']}>
        {MOCK_JOBS.map((job) => (
          <tr key={job.id} className="hover:bg-gray-50">
            <td className="px-5 py-4 border-r-[3px] border-black">
              <p className="text-[13px] font-black uppercase leading-none">{job.productName}</p>
              <p className="text-[10px] font-black text-gray-400 mt-1 uppercase tracking-tight">{job.id}</p>
            </td>
            <td className="px-5 py-4 border-r-[3px] border-black">
              <Badge status={job.status} />
            </td>
            <td className="px-5 py-4 border-r-[3px] border-black">
              <div className="w-10 h-10 nb-border rounded-full overflow-hidden bg-gray-100 flex items-center justify-center">
                 {job.previewUrl ? <img src={job.previewUrl} className="w-full h-full object-cover" /> : <div className="w-4 h-4 rounded-full bg-gray-300" />}
              </div>
            </td>
            <td className="px-5 py-4 border-r-[3px] border-black font-black text-[13px] uppercase">
              {job.cost.toFixed(2)} USDC
            </td>
            <td className="px-5 py-4 border-r-[3px] border-black font-mono text-[10px] font-bold text-gray-400 uppercase">
              {job.txHash.substring(0, 10)}...{job.txHash.substring(38)}
            </td>
            <td className="px-5 py-4 text-right">
              <div className="flex items-center justify-end gap-2">
                <Button variant="secondary" className="px-3 py-1.5 text-[10px]">VIEW</Button>
                <button className="nb-border p-1 bg-white hover:bg-gray-100"><MoreVertical size={16} /></button>
              </div>
            </td>
          </tr>
        ))}
      </Table>
    </div>
  );
};
