
import React from 'react';
import { Card, SectionHeader, Button } from '../components/UI';
import { FlaskConical } from 'lucide-react';

export const About = () => {
  const jumpLinks = [
    'OVERVIEW', 'ARCHITECTURE', 'END-TO-END FLOW', 'PAYMENTS + VERIFICATION',
    'AI GENERATION', 'PERSISTENCE', 'STOREFRONT', 'TESTING TOOLS'
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-12">
      <Card headerTitle="ARC — AGENTIC RETAIL COMMERCE" className="nb-shadow">
        <div className="flex justify-between items-start mb-10">
          <p className="text-sm font-black uppercase text-gray-600 leading-relaxed max-w-2xl">
            A full-stack demo where a merchant generates product media, settles a real 
            USDC payment on Arc testnet, persists assets to Supabase, and publishes a 
            product that appears in a storefront.
          </p>
          <div className="flex flex-col gap-3">
             <Button className="bg-black text-white px-8">NEW GENERATION</Button>
             <Button variant="secondary" className="flex items-center gap-2 justify-center">
                TESTING <FlaskConical size={16} />
             </Button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 mb-10">
          {[
            { label: 'PAYMENT RAIL', value: 'Arc Testnet + USDC' },
            { label: 'DURABLE MEDIA', value: 'Supabase Storage' },
            { label: 'APPS', value: 'Merchant Studio + Storefront' }
          ].map((item, i) => (
            <div key={i} className="nb-border p-4 bg-gray-50">
              <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1">{item.label}</p>
              <p className="text-sm font-black uppercase">{item.value}</p>
            </div>
          ))}
        </div>

        <div>
           <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-3">JUMP TO</p>
           <div className="flex flex-wrap gap-2">
              {jumpLinks.map(link => (
                <button key={link} className="nb-border px-4 py-1 rounded-full text-[10px] font-black hover:bg-[#FFD400] transition-colors">
                  {link}
                </button>
              ))}
           </div>
        </div>
      </Card>

      <div className="space-y-10">
        <SectionHeader title="WHAT THIS PROJECT DOES" subtitle="Only what exists in this repo: generation jobs, Arc payment proof, storage persistence, and storefront publishing." />
        
        <Card className="bg-[#FDFCF8] border-none shadow-none p-0">
          <div className="space-y-8">
            <p className="font-black text-sm leading-relaxed uppercase">
              ARC ties together three moving parts into a single, demoable pipeline: (1) a merchant-facing studio, (2) an API, and (3) a consumer storefront. The critical constraint is that the payment proof (Arc tx hash) and the deliverables (images/video) stay linked and durable.
            </p>

            <div className="nb-border p-6 rounded-sm bg-white">
               <p className="text-[10px] font-black text-gray-400 uppercase mb-4">CORE CONTRACT (PRODUCT TRUTH)</p>
               <ul className="space-y-3">
                  <li className="flex gap-4 text-xs font-black uppercase">
                    <span className="text-gray-300">-</span>
                    <span>A <span className="text-[#FFD400] bg-black px-1">job</span> represents one paid generation run.</span>
                  </li>
                  <li className="flex gap-4 text-xs font-black uppercase">
                    <span className="text-gray-300">-</span>
                    <span>A job stores the <span className="underline decoration-4 decoration-[#FFD400]">Arc tx hash</span> (payment proof), plus generation logs and outputs.</span>
                  </li>
                  <li className="flex gap-4 text-xs font-black uppercase">
                    <span className="text-gray-300">-</span>
                    <span>A <span className="text-[#FFD400] bg-black px-1">product</span> stores the final media URLs and publish state.</span>
                  </li>
                  <li className="flex gap-4 text-xs font-black uppercase">
                    <span className="text-gray-300">-</span>
                    <span>Storefront lists <span className="underline decoration-4 decoration-[#FFD400]">published products</span> directly from the API.</span>
                  </li>
               </ul>
            </div>

            <button className="flex items-center gap-3 font-black text-xs uppercase bg-white nb-border px-6 py-3 hover:bg-gray-100 transition-all">
              <span className="inline-block rotate-90 scale-150">▼</span> VIEW SYSTEM MAP (APPS + SERVICES)
            </button>
          </div>
        </Card>
      </div>
    </div>
  );
};
