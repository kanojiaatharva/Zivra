
import React from 'react';
import { Card, Button, Badge, SectionHeader } from '../components/UI';
import { MOCK_JOBS, CURRENCY_SYMBOL } from '../constants';
import { useNavigate } from 'react-router-dom';
import { TrendingUp, CheckCircle2, IndianRupee, ArrowRight } from 'lucide-react';

const StatCard = ({ title, value, icon: Icon, color }: any) => (
  <Card className="flex items-center gap-6">
    <div className={`p-4 rounded-xl border-2 border-black ${color}`}>
      <Icon size={24} strokeWidth={3} />
    </div>
    <div>
      <p className="text-sm font-black text-gray-500 uppercase tracking-widest">{title}</p>
      <p className="text-3xl font-black">{value}</p>
    </div>
  </Card>
);

export const Dashboard = () => {
  const navigate = useNavigate();

  return (
    <div className="space-y-12">
      <div className="flex justify-between items-end">
        <SectionHeader 
          title="Merchant Overview" 
          subtitle="Retail engine running at peak performance." 
        />
        <Button onClick={() => navigate('/new')} className="mb-8">
          Start Generation Engine +
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <StatCard title="Total Spend" value={`${CURRENCY_SYMBOL} 48,210`} icon={IndianRupee} color="bg-blue-200" />
        <StatCard title="Active Listings" value="124" icon={CheckCircle2} color="bg-green-200" />
        <StatCard title="Pipeline Load" value="High" icon={TrendingUp} color="bg-yellow-200" />
      </div>

      <Card headerTitle="RECENT PIPELINE ACTIVITY">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-left border-b-4 border-black">
                <th className="pb-4 font-black uppercase text-xs">Job ID</th>
                <th className="pb-4 font-black uppercase text-xs">Product</th>
                <th className="pb-4 font-black uppercase text-xs">Status</th>
                <th className="pb-4 font-black uppercase text-xs">Charge</th>
                <th className="pb-4 font-black uppercase text-xs text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {MOCK_JOBS.map((job) => (
                <tr key={job.id} className="hover:bg-gray-50">
                  <td className="py-4 font-mono font-bold text-xs">{job.id}</td>
                  <td className="py-4 font-black text-sm uppercase">{job.productName}</td>
                  <td className="py-4"><Badge status={job.status} /></td>
                  <td className="py-4 font-black">{CURRENCY_SYMBOL} {job.cost}</td>
                  <td className="py-4 text-right">
                    <Button variant="secondary" className="px-3 py-1 text-[10px]">DETAILS</Button>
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
