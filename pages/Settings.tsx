
import React, { useState } from 'react';
import { SectionHeader, Card, Button } from '../components/UI';
import { Target } from 'lucide-react';

export const Settings = () => {
  const [budget, setBudget] = useState('100');
  const spent = 15.77;
  const budgetNum = parseFloat(budget) || 100;
  const percentage = (spent / budgetNum) * 100;

  return (
    <div className="space-y-8">
      <SectionHeader title="Settings" subtitle="Agent policies and spend guardrails." />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        <Card headerTitle="AGENT GUARDRAILS" headerSubtitle="Control daily spend for automatic generation.">
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="nb-border p-1"><Target size={18} strokeWidth={3} /></div>
              <span className="font-black text-xs uppercase tracking-tight">Daily Budget</span>
            </div>
            
            <div className="space-y-2">
              <label className="text-[10px] font-black text-gray-400 uppercase">Budget (USDC)</label>
              <div className="flex gap-4">
                <input 
                  type="text" 
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  className="bg-white nb-border px-4 py-3 font-black text-lg w-full focus:outline-none"
                />
                <Button onClick={() => alert("Guardrails updated.")} className="px-8 bg-black text-white hover:bg-gray-800">SAVE</Button>
              </div>
            </div>

            <p className="text-[10px] font-black text-gray-400 uppercase leading-relaxed max-w-sm">
              The merchant agent blocks auto-generation when spend exceeds the daily cap.
            </p>
          </div>
        </Card>

        <Card headerTitle="SPEND TODAY" headerSubtitle="Tracks current spend against your daily cap.">
          <div className="space-y-8">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                 <div className="nb-border p-1 bg-gray-100"><Target size={18} strokeWidth={3} className="text-gray-400" /></div>
                 <span className="font-black text-xs uppercase tracking-tight">Spend</span>
              </div>
            </div>

            <div>
              <h3 className="text-4xl font-black">{spent.toFixed(2)} USDC</h3>
              <p className="text-[10px] font-black text-gray-400 uppercase mt-2">Budget: {budgetNum.toFixed(2)} USDC</p>
            </div>

            <div className="space-y-2">
               <div className="h-4 nb-border bg-gray-100 rounded-sm relative overflow-hidden">
                  <div 
                    className="absolute inset-y-0 left-0 bg-black transition-all duration-500" 
                    style={{ width: `${Math.min(percentage, 100)}%` }}
                  />
               </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};
